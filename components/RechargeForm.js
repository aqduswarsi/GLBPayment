import React, { useCallback, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import * as api from '../services/api';
import { Action, Choice, Field, Resource, preview, ui } from './ServicePage';

const actions = { mobile: api.rechargeMobile, dth: api.rechargeDth, fastag: api.rechargeFastag };

export default function RechargeForm({ service }) {
  const { id, modes, field } = service;
  const [number, setNumber] = useState('');
  const [type, setType] = useState(modes?.[0] || id);
  const [operator, setOperator] = useState('');
  const [circle, setCircle] = useState('');
  const [amount, setAmount] = useState(null);
  const options = useCallback(() => Promise.all([api.getOperators(id), api.getCircles()]), [id]);
  const load = useCallback(() => api.fetchPlans(operator, circle, type), [operator, circle, type]);

  function select(setter, value) {
    setter(value);
    setAmount(null);
  }

  function proceed() {
    if (!number.trim() || (id === 'mobile' && !/^\d{10}$/.test(number))) {
      return Alert.alert('Enter a valid ' + field.toLowerCase());
    }
    if (!amount) return Alert.alert('Select an operator, circle and plan');
    preview(actions[id]({ number: number.trim(), type, operator, circle, amount }));
  }

  return (
    <>
      <View style={ui.card}>
        <Text style={ui.sample}>Sample data</Text>
        {modes && <Choice label="Connection" items={modes} value={type} onChange={v => select(setType, v)} />}
        <Field label={field} value={number} onChangeText={setNumber} autoCapitalize="characters"
          keyboardType={id === 'fastag' ? 'default' : 'number-pad'} maxLength={id === 'mobile' ? 10 : 20} />
        <Resource load={options}>{([operators, circles]) => (
          <>
            <Choice label="Operator" items={operators} value={operator} onChange={v => select(setOperator, v)} />
            <Choice label="Circle" items={circles} value={circle} onChange={v => select(setCircle, v)} />
          </>
        )}</Resource>
      </View>
      <View style={ui.card}>
        <Text style={ui.label}>Plans · Sample data</Text>
        {operator && circle ? (
          <Resource key={[operator, circle, type].join(':')} load={load}>{plans => plans.map(([price, info]) => (
            <TouchableOpacity key={price} accessibilityRole="radio" accessibilityState={{ checked: amount === price }}
              style={[ui.chip, ui.row, amount === price && ui.selected]} onPress={() => setAmount(price)}>
              <Text style={ui.label}>₹{price}</Text>
              <Text style={ui.note}>{info}</Text>
            </TouchableOpacity>
          ))}</Resource>
        ) : <Text style={ui.note}>Choose an operator and circle to see plans.</Text>}
      </View>
      <Action label="Proceed" onPress={proceed} />
    </>
  );
}
