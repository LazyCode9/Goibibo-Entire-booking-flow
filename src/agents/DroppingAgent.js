export class DroppingAgent {
  constructor({ pageObject, context }) {
    this.pageObject = pageObject;
    this.context = context;
  }

  async run() {
    const droppingPoint = await this.pageObject.selectPoint('dropping');
    this.context.set('droppingPoint', droppingPoint);
  }
}
