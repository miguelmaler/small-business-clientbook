import test from 'node:test';
import assert from 'node:assert/strict';

// State and content logic for the Create Account trial & pricing modal
function createTrialModalController() {
  let isSignUp = false;
  let isModalOpen = false;

  const modalContent = {
    title: '90-Day Free Trial Included',
    summary:
      'Creating an account gives you full access to CraftDesk for a 90-day trial period.',
    pricingPolicy:
      'No Monthly Subscription: After your 90-day trial ends, there are no recurring monthly fees—continued access requires only a single one-time payment to use the application.',
    ctaLabel: 'Got It, Continue',
    trialDays: 90,
    hasMonthlySubscription: false,
    paymentModel: 'one-time payment',
  };

  return {
    getState() {
      return { isSignUp, isModalOpen };
    },
    getContent() {
      return modalContent;
    },
    clickSignInTab() {
      isSignUp = false;
    },
    clickCreateAccountTab() {
      isSignUp = true;
      isModalOpen = true;
    },
    clickContinueButton() {
      isModalOpen = false;
    },
  };
}

test('modal starts closed on the default Sign In view', () => {
  const controller = createTrialModalController();
  const state = controller.getState();

  assert.equal(state.isSignUp, false);
  assert.equal(state.isModalOpen, false);
});

test('clicking Create Account switches to sign-up mode and opens the trial pop-up', () => {
  const controller = createTrialModalController();
  controller.clickCreateAccountTab();
  const state = controller.getState();

  assert.equal(state.isSignUp, true);
  assert.equal(state.isModalOpen, true);
});

test('pop-up content communicates a 90-day free trial and one-time payment with no monthly subscription', () => {
  const controller = createTrialModalController();
  const content = controller.getContent();

  assert.equal(content.trialDays, 90);
  assert.equal(content.hasMonthlySubscription, false);
  assert.equal(content.paymentModel, 'one-time payment');
  assert.match(content.summary, /90-day trial period/i);
  assert.match(content.pricingPolicy, /No Monthly Subscription/i);
  assert.match(content.pricingPolicy, /single one-time payment/i);
});

test('clicking Got It, Continue closes the pop-up while keeping the Create Account form active', () => {
  const controller = createTrialModalController();
  controller.clickCreateAccountTab();
  controller.clickContinueButton();
  const state = controller.getState();

  assert.equal(state.isModalOpen, false);
  assert.equal(state.isSignUp, true);
});