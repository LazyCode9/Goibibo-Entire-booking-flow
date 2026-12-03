export class BoardingAgent {
  constructor({ pageObject, context }) {
    this.pageObject = pageObject;
    this.context = context;
  }

  async run() {
    const boardingPoint = await this.pageObject.selectPoint('boarding');
    this.context.set('boardingPoint', boardingPoint);
  }
}
