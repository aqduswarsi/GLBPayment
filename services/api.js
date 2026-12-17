import { sampleCard, sampleNumber } from '../data/cards';
import { rates, holdings, stocks, funds } from '../data/invest';
import { groups, extras, circles, operators, plans, providers, sampleBill, unavailable } from '../data/services';

// TODO GET /services
export function getServices() {
  return groups;
}

// TODO GET /services/:id
export function getService(id) {
  for (const group of groups) {
    const item = group.items.find(entry => entry.id === id);
    if (item) return { ...item, kind: group.kind };
  }
  return extras.find(item => item.id === id) || null;
}

// TODO GET /recharges/:id/operators
export async function getOperators(id) {
  return operators[id] || [];
}

// TODO GET /recharges/circles
export async function getCircles() {
  return circles;
}

// TODO GET /recharges/plans?operator=&circle=&type=
export async function fetchPlans(operator, circle, type) {
  if (!circles.includes(circle)) return [];
  const id = Object.keys(operators).find(key => operators[key].includes(operator));
  if (!id) return [];
  return plans[id === 'mobile' ? type || 'Prepaid' : id] || [];
}

// TODO POST /recharges/mobile
export async function rechargeMobile(details) {
  return unavailable;
}

// TODO POST /recharges/dth
export async function rechargeDth(details) {
  return unavailable;
}

// TODO POST /recharges/fastag
export async function rechargeFastag(details) {
  return unavailable;
}

// TODO GET /bills/:type/providers
export async function getProviders(type) {
  return providers[type] || [];
}

// TODO POST /bills/lookup
export async function fetchBill(provider, consumerNumber) {
  if (!provider || !consumerNumber) return null;
  return { ...sampleBill, provider, consumerNumber };
}

// TODO POST /bills/pay
export async function payBill(bill) {
  return unavailable;
}

// TODO GET /invest/gold/rate
export async function getGoldRate() {
  return rates.gold;
}

// TODO GET /invest/silver/rate
export async function getSilverRate() {
  return rates.silver;
}

// TODO GET /invest/holdings
export async function getHoldings() {
  return holdings;
}

// TODO POST /invest/gold/buy
export async function buyGold(amount) {
  return unavailable;
}

// TODO POST /invest/gold/sell
export async function sellGold(amount) {
  return unavailable;
}

// TODO POST /invest/silver/buy
export async function buySilver(amount) {
  return unavailable;
}

// TODO POST /invest/silver/sell
export async function sellSilver(amount) {
  return unavailable;
}

// TODO GET /invest/stocks
export async function getStocks() {
  return stocks;
}

// TODO GET /invest/stocks/:symbol
export async function getStock(symbol) {
  return stocks.find(item => item.symbol === symbol);
}

// TODO POST /invest/stocks/:symbol/buy
export async function buyStock(symbol) {
  return unavailable;
}

// TODO POST /invest/stocks/:symbol/sell
export async function sellStock(symbol) {
  return unavailable;
}

// TODO GET /invest/funds
export async function getFunds() {
  return funds;
}

// TODO GET /invest/funds/:symbol
export async function getFund(symbol) {
  return funds.find(item => item.symbol === symbol);
}

// In-memory demo catalogue, scoped to the mounted Money screen.
let catalogue = [];

// TODO GET /cards
export function getCards(accounts, holder) {
  if (accounts) {
    catalogue = accounts.map((account, index) =>
      sampleCard(index, String(account.saving_number || 'XXXX').slice(-4), holder)
    );
  }
  return catalogue;
}

// TODO GET /cards/:id
export function getCardDetails(cardId) {
  return getCards().find(card => card.id === cardId);
}

// TODO POST /cards/:id/reveal
export function revealCard(cardId, pin) {
  return sampleNumber(getCardDetails(cardId), pin);
}

// TODO PATCH /cards/:id/status
export function setCardStatus(cardId, status) {
  return { ...getCardDetails(cardId), status };
}

// TODO PATCH /cards/:id/limits
export function setCardLimits(cardId, limits) {
  return { ...getCardDetails(cardId), limits };
}

// TODO PATCH /cards/:id/controls
export function setCardControls(cardId, controls) {
  return { ...getCardDetails(cardId), controls };
}
