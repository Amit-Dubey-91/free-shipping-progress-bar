import '@shopify/ui-extensions/preact';
import {render} from 'preact';

const DEFAULT_FREE_SHIPPING_THRESHOLD = 2000;

/**
 * Resolves a valid positive threshold from extension settings, falling back to 2000.
 * @param {unknown} value
 * @returns {number}
 */
function resolveThreshold(value) {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    typeof value === 'boolean'
  ) {
    return DEFAULT_FREE_SHIPPING_THRESHOLD;
  }

  const numericValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numericValue) && numericValue > 0
    ? numericValue
    : DEFAULT_FREE_SHIPPING_THRESHOLD;
}

/**
 * Formats a numeric amount using the store's ISO 4217 currency code.
 * @param {number} amount
 * @param {string} currencyCode
 * @returns {string}
 */
function formatCurrency(amount, currencyCode) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currencyCode,
  }).format(amount);
}

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const subtotal = shopify.cost.subtotalAmount.value;
  const discountAllocations = shopify.discountAllocations.value ?? [];
  const threshold = resolveThreshold(
    shopify.settings.value?.free_shipping_threshold,
  );

  const rawSubtotal = Number(subtotal?.amount ?? 0);
  const totalCartDiscounts = discountAllocations.reduce((sum, allocation) => {
    const amount = Number(allocation?.discountedAmount?.amount ?? 0);
    return sum + (Number.isFinite(amount) ? Math.max(0, amount) : 0);
  }, 0);

  const cartTotal = Math.max(0, rawSubtotal - totalCartDiscounts);
  const currencyCode = subtotal?.currencyCode ?? 'INR';

  const remaining = Math.max(0, threshold - cartTotal);
  const progress = Math.min(Math.max((cartTotal / threshold) * 100, 0), 100);
  const isUnlocked = remaining === 0;

  const formattedRemaining = formatCurrency(remaining, currencyCode);
  const formattedSubtotal = formatCurrency(cartTotal, currencyCode);
  const formattedThreshold = formatCurrency(threshold, currencyCode);

  if (isUnlocked) {
    return (
      <s-banner heading="Free Shipping" tone="success">
        <s-stack gap="base">
          <s-text>Congratulations! You've unlocked free shipping!</s-text>
          <s-progress
            value={100}
            max={100}
            accessibilityLabel="Free shipping progress: 100%"
          />
          <s-text color="subdued" type="small">
            {formattedSubtotal} / {formattedThreshold}
          </s-text>
        </s-stack>
      </s-banner>
    );
  }

  return (
    <s-banner heading="Free Shipping" tone="info">
      <s-stack gap="base">
        <s-text>
          Add <s-text type="strong">{formattedRemaining}</s-text> more for free
          shipping!
        </s-text>
        <s-progress
          value={progress}
          max={100}
          accessibilityLabel={`Free shipping progress: ${Math.round(progress)}%`}
        />
        <s-text color="subdued" type="small">
          {formattedSubtotal} / {formattedThreshold}
        </s-text>
      </s-stack>
    </s-banner>
  );
}