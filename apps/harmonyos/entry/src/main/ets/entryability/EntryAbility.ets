import { UIAbility, Want, window } from '@kit.AbilityKit';

export default class EntryAbility extends UIAbility {
  onCreate(_want: Want): void {
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    windowStage.loadContent('pages/Index', (error) => {
      if (error.code) {
        console.error('FDEhub page load failed: ' + error.message);
      }
    });
  }
}
