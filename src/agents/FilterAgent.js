export class FilterAgent {
  constructor({ pageObject, context }) {
    this.pageObject = pageObject;
    this.context = context;
  }

  async run() {
    await this.pageObject.waitForResults();
    await this.pageObject.applySimpleFilter('AC');
    await this.pageObject.applySimpleFilter('Sleeper');
    await this.pageObject.applyDepartureWindow();
    const visibleBusCount = await this.pageObject.countVisibleBusCards();
    if (!visibleBusCount) throw new Error('No visible bus cards remain after applying the requested filters.');
    this.context.set('filters', { ac: true, sleeper: true, departure: { from: '18:00', to: '24:00' } });
    this.context.set('visibleBusCount', visibleBusCount);
  }
}
