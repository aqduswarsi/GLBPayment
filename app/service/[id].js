import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ServiceRoute } from '../../components/ServiceRoute';

export default function Service() {
  const { id } = useLocalSearchParams();
  return <ServiceRoute id={id} />;
}
