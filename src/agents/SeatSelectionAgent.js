export class SeatSelectionAgent {
  constructor({ pageObject, context }) {
    this.pageObject = pageObject;
    this.context = context;
  }

  async run() {
    const seat = await this.pageObject.chooseRandomSeat();
    this.context.set('seat', seat);
    this.context.set('fare', seat.price);
    await this.pageObject.continueToReview();
  }
}
