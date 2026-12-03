export class BusSelectionAgent {
  constructor({ pageObject, context }) {
    this.pageObject = pageObject;
    this.context = context;
  }

  async run() {
    const selectedBus = await this.pageObject.chooseRandomBus();
    this.context.set('selectedBus', selectedBus);
  }
}
