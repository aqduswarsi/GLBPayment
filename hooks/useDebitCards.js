import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { fetchCards, setCardCatalogue } from '../services/api';

export default function useDebitCards() {
  const router = useRouter();
  const [cards, setCards] = useState([]);
  const [state, setState] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setState('loading');
    SecureStore.getItemAsync('user_token')
      .then(token => fetchCards(token, signal))
      .then(items => {
        if (signal.aborted) return;
        setCards(items);
        setState('ready');
      })
      .catch(() => {
        if (!signal.aborted) setState('error');
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => () => setCardCatalogue([], cards), [cards]);

  function openCard(card) {
    setCardCatalogue(cards);
    router.push({ pathname: '/card/[id]', params: { id: card.id } });
  }

  return { cards, state, openCard, retry: () => setAttempt(n => n + 1) };
}
