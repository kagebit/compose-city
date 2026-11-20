import { describe, expect, it } from 'vitest';
import { parseCompose, parsePort } from '../src/lib/compose';
import { classify } from '../src/lib/ip';
import { defaultRules, evaluate, switchValues } from '../src/lib/rules';

const p = (hostIP: string, hostPort: number, containerPort: number, proto: string, exposure: string) =>
  expect.objectContaining({ hostIP, hostPort, containerPort, proto, exposure });

describe('parsePort (same table as kage)', () => {
  const cases: [unknown, ReturnType<typeof p>[]][] = [
    ['3306:3306', [p('', 3306, 3306, 'tcp', 'all')]],
    ['127.0.0.1:6333:6333', [p('127.0.0.1', 6333, 6333, 'tcp', 'loopback')]],
    ['8080', [p('', 0, 8080, 'tcp', 'all')]],
    [5432, [p('', 0, 5432, 'tcp', 'all')]],
    ['0.0.0.0:80:80', [p('0.0.0.0', 80, 80, 'tcp', 'all')]],
    ['[::1]:80:80', [p('::1', 80, 80, 'tcp', 'loopback')]],
    ['[::]:80:80', [p('::', 80, 80, 'tcp', 'all')]],
    ['192.168.1.10:53:53/udp', [p('192.168.1.10', 53, 53, 'udp', 'specific')]],
    ['127.0.0.2:80:80', [p('127.0.0.2', 80, 80, 'tcp', 'loopback')]],
    ['8000-8002:9000-9002', [p('', 8000, 9000, 'tcp', 'all'), p('', 8001, 9001, 'tcp', 'all'), p('', 8002, 9002, 'tcp', 'all')]],
    ['9000-9001', [p('', 0, 9000, 'tcp', 'all'), p('', 0, 9001, 'tcp', 'all')]],
    ['8000-8002:80', [p('', 8000, 80, 'tcp', 'all'), p('', 8001, 80, 'tcp', 'all'), p('', 8002, 80, 'tcp', 'all')]],
    [{ target: 80, published: '8080', host_ip: '127.0.0.1', protocol: 'tcp' }, [p('127.0.0.1', 8080, 80, 'tcp', 'loopback')]],
    [{ target: 80 }, [p('', 0, 80, 'tcp', 'all')]],
    [{ target: 5432, published: 5432 }, [p('', 5432, 5432, 'tcp', 'all')]],
  ];
  for (const [input, want] of cases) {
    it(JSON.stringify(input), () => expect(parsePort(input)).toEqual(want));
  }
  for (const bad of ['abc', '70000:80', '1:2:3:4:5', '80-70:80-70', '8000-8001:9000-9005', { published: 80 }, true, 80.5, '1-65535:1-65535', '1-65535:80']) {
    it(`rejects ${JSON.stringify(bad)}`, () => expect(() => parsePort(bad)).toThrow());
  }
});

describe('classify', () => {
  it.each([
    ['0.0.0.0', 'unspecified'], ['::', 'unspecified'], ['127.0.0.1', 'loopback'], ['127.9.9.9', 'loopback'],
    ['::1', 'loopback'], ['::ffff:127.0.0.1', 'loopback'], ['::ffff:0.0.0.0', 'other'], ['10.0.0.5', 'other'],
    ['fe80::1%eth0', 'other'], ['2001:db8::1', 'other'],
  ])('%s is %s', (ip, kind) => expect(classify(ip)).toBe(kind));
  it.each(['01.2.3.4', '256.1.1.1', 'localhost', '1.2.3', ':::', '1::2::3', 'g::1'])('%s is not an address', (ip) =>
    expect(classify(ip)).toBeNull());
});

describe('parseCompose', () => {
  it('reads what the rules need and never keeps a value', () => {
    const { services, error } = parseCompose(
      'services:\n  web:\n    image: nginx:1.27\n    environment:\n      - DB_PASSWORD=hunter2\n      - API_TOKEN=${API_TOKEN}\n    mem_limit: 256m\n    restart: on-failure:3\n    privileged: yes\n    healthcheck:\n      test: ["CMD", "true"]\n',
    );
    expect(error).toBeUndefined();
    const web = services[0];
    expect(web.env).toEqual([
      { key: 'DB_PASSWORD', hasValue: true, reference: false, switch: false },
      { key: 'API_TOKEN', hasValue: true, reference: true, switch: false },
    ]);
    expect(JSON.stringify(services)).not.toContain('hunter2');
    expect([web.memoryLimit, web.restartPolicy, web.privileged, web.hasHealthcheck]).toEqual([256 << 20, 'on-failure:3', true, true]);
  });

  it('records the source range of short-syntax ports for the fix', () => {
    const text = 'services:\n  db:\n    image: x:1\n    ports: ["3306:3306", \'5432:5432\']\n';
    const [port, port2] = parseCompose(text).services[0].ports;
    expect(text.slice(...port.range!)).toBe('"3306:3306"');
    expect(text.slice(...port2.range!)).toBe("'5432:5432'");
    expect(port.raw).toBe('3306:3306');
  });

  it.each([
    ['not yaml', 'a: [\n'],
    ['no services key', "version: '3'\n"],
    ['services not a map', 'services: [a, b]\n'],
    ['no services at all', 'services: {}\n'],
    ['bad port', "services:\n  a:\n    image: x:1\n    ports: ['nope']\n"],
    ['service not a map', 'services:\n  a: 3\n'],
    ['too large', 'services:\n  a:\n    image: x:1\n#' + 'x'.repeat(1 << 20)],
  ])('%s is an error', (_, text) => expect(parseCompose(text).error).toBeTruthy());

  it('never quotes the file in an error', () => {
    for (const text of ['DB_PASSWORD=hunter2supersecret\n', 'hunter2supersecret\n', 'services: hunter2supersecret\n', 'services:\n  a:\n    image: hunter2supersecret\n   bad: [\n']) {
      const { error } = parseCompose(text);
      expect(error).toBeTruthy();
      expect(error).not.toMatch(/hunter2|DB_PASS/);
    }
  });

  it('refuses more than 4096 ports in a file', () => {
    const lines = Array.from({ length: 10 }, () => '      - "1000-2000:1000-2000"').join('\n');
    expect(parseCompose(`services:\n  a:\n    image: x:1\n    ports:\n${lines}\n`).error).toMatch(/4096/);
  });
});

// A switch such as MARIADB_RANDOM_ROOT_PASSWORD: "1" is a setting, not a secret (same case as kage).
describe('R6 ignores switch values', () => {
  it('flags only the real secret', () => {
    const yml = [
      'services:',
      '  db:',
      '    image: x:1',
      '    environment:',
      '      MARIADB_RANDOM_ROOT_PASSWORD: "1"',
      '      ALLOW_EMPTY_PASSWORD: yes',
      '      SKIP_TOKEN: "off"',
      '      DB_PASSWORD: hunter2',
      '',
    ].join('\n');
    const keys = evaluate(parseCompose(yml).services)
      .filter((f) => f.ruleID === 'R6')
      .map((f) => f.vars.key);
    expect(keys).toEqual(['DB_PASSWORD']);
  });

  it('takes the list from the synced rules (R6 ignore_values), not from code', () => {
    const r6 = defaultRules.rules.find((r) => r.id === 'R6');
    expect(r6?.params?.ignore_values).toHaveLength(8);
    expect(switchValues).toEqual(r6?.params?.ignore_values?.map((v) => v.trim().toLowerCase()));
  });
});
