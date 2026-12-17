import React, { useCallback, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../constants/theme';
import * as api from '../services/api';
import { Action, Field, Resource, preview, ui } from './ServicePage';

function Chart() {
  return (
    <View style={{ backgroundColor: colors.lilac, borderRadius: radius.md, alignItems: 'center', padding: spacing.xxl }}>
      <MaterialCommunityIcons name="chart-line" size={48} color={colors.violet} />
      <Text style={ui.label}>Price chart · Coming soon</Text>
    </View>
  );
}

function Trade({ buy, sell, value }) {
  return (
    <View style={ui.row}>
      <Action label="Buy" onPress={() => preview(buy(value))} />
      <Action label="Sell" secondary onPress={() => preview(sell(value))} />
    </View>
  );
}

function Metal({ id }) {
  const [amount, setAmount] = useState('');
  const gold = id === 'gold';
  return (
    <>
      <View style={ui.card}>
        <Text style={ui.sample}>Today’s rate · Indicative price</Text>
        <Resource load={gold ? api.getGoldRate : api.getSilverRate}>
          {rate => <Text style={ui.price}>₹{rate} / g</Text>}
        </Resource>
        <Chart />
      </View>
      <View style={ui.card}>
        <Field label="Amount (₹)" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} placeholder="0.00" />
        <Trade buy={gold ? api.buyGold : api.buySilver} sell={gold ? api.sellGold : api.sellSilver} value={amount} />
      </View>
      <View style={ui.card}>
        <Text style={ui.label}>Holdings · Sample data</Text>
        <Resource load={api.getHoldings}>{values => <Text style={ui.price}>{values[id]} g</Text>}</Resource>
      </View>
    </>
  );
}

function Change({ value }) {
  return <Text style={{ color: value >= 0 ? colors.success : colors.danger }}>{value > 0 ? '+' : ''}{value}%</Text>;
}

function Market({ id }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const stocks = id === 'stocks';
  return (
    <>
      {stocks && <Field label="Search stocks" placeholder="Name or symbol" value={search} onChangeText={setSearch} />}
      <Text style={ui.sample}>{stocks ? 'Watchlist' : 'Funds'} · Sample data</Text>
      <Resource load={stocks ? api.getStocks : api.getFunds}>{items => {
        const results = items.filter(item =>
          (item.name + ' ' + item.symbol).toLowerCase().includes(search.trim().toLowerCase()));
        if (!results.length) return <Text style={ui.note}>No matching stocks.</Text>;
        return results.map(item => (
          <TouchableOpacity key={item.symbol} accessibilityRole="button" style={[ui.card, ui.row]}
            onPress={() => router.push(`/service/${id}/${item.symbol}`)}>
            <View style={ui.grow}>
              <Text style={ui.label}>{item.name}</Text>
              <Text style={ui.note}>{stocks ? item.symbol : item.category}</Text>
            </View>
            <View>
              <Text style={ui.label}>{stocks ? '' : 'NAV '}₹{item.price.toFixed(2)}</Text>
              {stocks && <Change value={item.change} />}
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
          </TouchableOpacity>
        ));
      }}</Resource>
    </>
  );
}

export function InvestmentDetail({ id, symbol }) {
  const stocks = id === 'stocks';
  const load = useCallback(() => id === 'stocks' ? api.getStock(symbol) : api.getFund(symbol), [id, symbol]);
  if (!stocks && id !== 'funds') return <Text style={ui.note}>Details unavailable.</Text>;
  return (
    <Resource key={symbol} load={load}>{item => (
      <View style={ui.card}>
        <Text style={ui.label}>{item.name}</Text>
        <Text style={ui.sample}>Sample data · {stocks ? item.symbol : item.category}</Text>
        <Text style={ui.price}>{stocks ? '' : 'NAV '}₹{item.price.toFixed(2)}</Text>
        {stocks ? (
          <>
            <Change value={item.change} />
            <Chart />
            <Trade buy={api.buyStock} sell={api.sellStock} value={symbol} />
          </>
        ) : (
          <>
            <Text style={ui.label}>Risk level · {item.risk}</Text>
            <Text style={ui.label}>Minimum investment · ₹{item.minimum}</Text>
          </>
        )}
      </View>
    )}</Resource>
  );
}

export default function Invest({ service: { id } }) {
  return id === 'gold' || id === 'silver' ? <Metal id={id} /> : <Market id={id} />;
}
