import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { krwPer, loadFxRates } from './fx';
import { expenseStore } from './sync';

/** 선택한 여행의 지출. 폰에 저장한 것을 바로 보여 주고, 서버와는 뒤에서 맞춘다 */
export function useExpenses(tripId) {
  const [items, setItems] = useState([]);
  const [rates, setRates] = useState(null);

  const load = useCallback(async () => {
    setItems(tripId ? await expenseStore.list(tripId) : []);
  }, [tripId]);

  const sync = useCallback(async () => {
    if (!tripId) return;
    await expenseStore.sync(tripId);
    await load();
  }, [tripId, load]);

  useFocusEffect(
    useCallback(() => {
      loadFxRates().then(setRates);
      load().then(sync);
    }, [load, sync])
  );

  return {
    items,
    pending: items.filter((x) => x.syncStatus === 'pending').length,
    /** 통화 1 단위가 몇 원인지. 환율을 읽기 전이면 null */
    rateOf: useCallback((currency) => (rates ? krwPer(currency, rates) : null), [rates]),
    save: async (expense) => {
      await expenseStore.put(expense);
      await load();
      sync();
    },
    remove: async (clientId) => {
      await expenseStore.remove(clientId);
      await load();
      sync();
    }
  };
}
