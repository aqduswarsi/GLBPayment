import React from 'react';
import { Text, View } from 'react-native';
import AppIcon from './AppIcon';
import { getService } from '../services/api';
import { ServicePage, ui } from './ServicePage';
import RechargeForm from './RechargeForm';
import BillForm from './BillForm';
import PayContact from './PayContact';
import Invest from './Invest';

function Placeholder({ service }) {
  return (
    <View style={[ui.card, { alignItems: 'center' }]}>
      <AppIcon name={service.icon} size={46} tile={74} />
      <Text style={ui.label}>{service.label}</Text>
      <Text style={ui.sample}>Coming soon</Text>
    </View>
  );
}

const screens = { recharge: RechargeForm, bill: BillForm, invest: Invest, placeholder: Placeholder };

export function ServiceRoute({ id }) {
  const service = getService(id);
  const Screen = id === 'contact' ? PayContact : screens[service?.kind];
  return (
    <ServicePage title={service?.label || 'Services'}>
      {Screen ? <Screen key={id} service={service} /> : <Text style={ui.note}>Service unavailable.</Text>}
    </ServicePage>
  );
}
