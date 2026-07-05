'use client';

import styles from './TabBar.module.css';

const TABS = [
  { id: 'simulador', label: 'Simulador' },
  { id: 'calculo', label: 'Cálculo' },
];

export default function TabBar({ activeTab, onTabChange }) {
  return (
    <div className={styles.tabbar}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`${styles.tab} ${activeTab === tab.id ? styles.active : ''}`}
          onClick={() => onTabChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
