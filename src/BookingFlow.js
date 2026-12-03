import { JourneyContext } from './context/JourneyContext.js';
import { SearchPage } from './pages/SearchPage.js';
import { ResultsPage } from './pages/ResultsPage.js';
import { CheckoutPage } from './pages/CheckoutPage.js';
import { SearchAgent } from './agents/SearchAgent.js';
import { FilterAgent } from './agents/FilterAgent.js';
import { BusSelectionAgent } from './agents/BusSelectionAgent.js';
import { BoardingAgent } from './agents/BoardingAgent.js';
import { DroppingAgent } from './agents/DroppingAgent.js';
import { SeatSelectionAgent } from './agents/SeatSelectionAgent.js';
import { ReviewValidationAgent } from './agents/ReviewValidationAgent.js';
import { TravellerAgent } from './agents/TravellerAgent.js';
import { saveBookingDocument } from './utils/bookingDocument.js';

export class BookingFlow {
  constructor(page, config, url) {
    this.context = new JourneyContext();
    this.searchPage = new SearchPage(page);
    this.resultsPage = new ResultsPage(page);

    this.checkoutPage = new CheckoutPage(page);
    this.agents = [
      new SearchAgent({ pageObject: this.searchPage, context: this.context, config, url }),
      new FilterAgent({ pageObject: this.resultsPage, context: this.context }),

      new BusSelectionAgent({ pageObject: this.resultsPage, context: this.context }),

      new BoardingAgent({ pageObject: this.checkoutPage, context: this.context }),

      new DroppingAgent({ pageObject: this.checkoutPage, context: this.context }),
      new SeatSelectionAgent({ pageObject: this.checkoutPage, context: this.context }),
      
      new ReviewValidationAgent({ pageObject: this.checkoutPage, context: this.context }),

      new TravellerAgent({ pageObject: this.checkoutPage, context: this.context, config })
    ];
  }

  async run() {
    for (const agent of this.agents) await agent.run();

    const bookingDocument = await saveBookingDocument(this.context.snapshot());
    this.context.set('bookingDocument', bookingDocument);
    return this.context.snapshot();
  }
}
