import { faker } from '@faker-js/faker';

export class TravellerAgent {
  constructor({ pageObject, context, config }) {
    this.pageObject = pageObject;
    this.context = context;
    this.config = config;
  }

  async run() {
    const traveller = {
      name: faker.person.fullName(),
      age: faker.number.int({ min: 18, max: 75 })
    };
    const contact = {
      email: faker.internet.email(),
      phone: `${faker.helpers.arrayElement(['6', '7', '8', '9'])}${faker.string.numeric(9)}`
    };
    const billing = {
      address: faker.location.streetAddress(),
      state: this.config.billingState,
      pincode: this.config.billingPincode
    };

    await this.pageObject.fillField('full name|traveller name|passenger name', traveller.name, 'traveller name');
    await this.pageObject.fillField('age', String(traveller.age), 'traveller age');
    
    traveller.gender = await this.pageObject.selectTravellerGender();

    await this.pageObject.fillField('email', contact.email, 'contact email');

    await this.pageObject.fillField('mobile|phone|contact number', contact.phone, 'contact phone');
    await this.pageObject.fillField('address', billing.address, 'billing address');

    await this.pageObject.selectState(billing.state);
    await this.pageObject.fillField('pin ?code|postal code|zip', billing.pincode, 'billing pincode');
    await this.pageObject.selectProfileSavePreference();


    this.context.set('traveller', traveller);
    this.context.set('contact', contact);
    this.context.set('billing', billing);
    this.context.set('saveBillingDetails', true);
  }
}
