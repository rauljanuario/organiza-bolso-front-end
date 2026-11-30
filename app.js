import { AppModel } from './models/app-model.js';
import { AppView } from './views/app-view.js';
import { AppController } from './controllers/app-controller.js';

const model = new AppModel();
const view = new AppView();
const controller = new AppController(model, view);

controller.init();
