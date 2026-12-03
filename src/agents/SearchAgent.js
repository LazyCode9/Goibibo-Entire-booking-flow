export class SearchAgent {
  constructor({ pageObject, context, config, url }) {
    this.pageObject = pageObject;
    
    this.context = context;
    this.config = config;
    this.url = url;
  }

  async run() {
    await this.pageObject.open(this.url);
    const origin = await this.pageObject.chooseCity(this.config.fromQuery, 0, 'origin');

    const destination = await this.pageObject.chooseCity(this.config.toQuery, 1, 'destination');
    const travelDate = await this.pageObject.chooseFutureDate();

    this.context.set('route', { origin, destination });

    this.context.set('travelDate', travelDate);
    await this.pageObject.search();
  }
}
