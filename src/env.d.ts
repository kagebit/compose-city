/// <reference types="astro/client" />
declare module '*.yml?raw' {
  const text: string;
  export default text;
}
