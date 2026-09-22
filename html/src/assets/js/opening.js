import '../styles/base/opening-base.css';
import '../styles/components/opening.css';
import '../styles/components/opening-variants.css';
import '../styles/components/opening-themes.css';
import { OpeningExperience } from './components/opening-experience.js';
import { OpeningTheme } from './components/opening-theme.js';

new OpeningTheme(document.body).mount();
new OpeningExperience(document.querySelector('[data-welcome]')).mount();
