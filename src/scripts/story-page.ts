// The scroll story, on its own page: the home page is one screen, the story is for whoever wants to scroll.
import homelab from '../examples/homelab.yml?raw';
import { scan } from '../lib/scan';
import { layoutCity } from '../scene/layout';
import { webglAvailable } from '../scene/webgl';
import { startStory } from './story';

const wide = matchMedia('(min-width: 768px)').matches && webglAvailable();
startStory(wide ? () => import('../scene/city') : null, layoutCity(scan(homelab)));
