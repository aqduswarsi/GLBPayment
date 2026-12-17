import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { InvestmentDetail } from '../../../components/Invest';
import { ServicePage } from '../../../components/ServicePage';
import { getService } from '../../../services/api';

export default function Detail() {
  const { id, symbol } = useLocalSearchParams();
  return (
    <ServicePage title={getService(id)?.label || 'Invest'}>
      <InvestmentDetail id={id} symbol={symbol} />
    </ServicePage>
  );
}
