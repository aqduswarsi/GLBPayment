import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { getProviders, fetchBill, payBill } from '../services/api';
import { Action, Choice, Field, Resource, preview, ui } from './ServicePage';

export default function BillForm({ service }) {
  const [type, setType] = useState(service.modes?.[0] || service.id);
  const load = useCallback(() => getProviders(type), [type]);
  return (
    <>
      {service.modes && (
        <View style={ui.card}>
          <Choice label="Connection" items={service.modes} value={type} onChange={setType} />
        </View>
      )}
      <Resource key={type} load={load}>{providers => <Lookup providers={providers} />}</Resource>
    </>
  );
}

function Lookup({ providers }) {
  const [provider, setProvider] = useState('');
  const [number, setNumber] = useState('');
  const [query, setQuery] = useState(null);
  const load = useCallback(() => (query ? fetchBill(query.provider, query.number) : Promise.resolve(null)), [query]);

  function lookup() {
    if (!provider || !number.trim()) return Alert.alert('Choose a provider and enter a consumer number');
    setQuery({ provider, number: number.trim() });
  }

  return (
    <>
      <View style={ui.card}>
        <Text style={ui.sample}>Sample data · Use a test consumer number</Text>
        <Choice label="Provider" items={providers} value={provider}
          onChange={value => { setProvider(value); setQuery(null); }} />
        <Field label="Consumer number" value={number} maxLength={24}
          onChangeText={value => { setNumber(value); setQuery(null); }} />
        <Action label="Fetch Bill" onPress={lookup} />
      </View>
      {!query ? <Text style={ui.note}>Fetch a bill to see the summary.</Text> : (
        <Resource load={load}>{bill => (
          <View style={ui.card}>
            <Text style={ui.sample}>Bill summary · Sample data</Text>
            <Text style={ui.label}>{bill.provider} · {bill.consumerNumber}</Text>
            <Text style={ui.note}>{bill.reference} · Due {bill.due}</Text>
            <Text style={ui.price}>₹{bill.amount}</Text>
            <Action label="Pay" onPress={() => preview(payBill(bill))} />
          </View>
        )}</Resource>
      )}
    </>
  );
}
