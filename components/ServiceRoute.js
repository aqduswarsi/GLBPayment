import React from 'react';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../constants/theme';
import { getService } from '../services/api';
import { ServicePage, ui } from './ServicePage';
import RechargeForm from './RechargeForm';
import BillForm from './BillForm';
import Invest from './Invest';

function Placeholder({ service }) {
  return (
    <View style={[ui.card, { alignItems: 'center' }]}>
      <MaterialCommunityIcons name={service.icon} size={48} color={colors.primary} />
      <Text style={ui.label}>{service.label}</Text>
      <Text style={ui.sample}>Coming soon</Text>
    </View>
  );
}

const screens = { recharge: RechargeForm, bill: BillForm, invest: Invest, placeholder: Placeholder };

export function ServiceRoute({ id }) {
  const service = getService(id);
  const Screen = screens[service?.kind];
  return (
    <ServicePage title={service?.label || 'Services'}>
      {Screen ? <Screen key={id} service={service} /> : <Text style={ui.note}>Service unavailable.</Text>}
    </ServicePage>
  );
}
