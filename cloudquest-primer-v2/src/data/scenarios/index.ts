import { Scenario } from '../../types';
import { trafficSpikeScenario } from './trafficSpike';
import { cloudStorageSecurityScenario } from './cloudStorageSecurity';
import { microservicesDecompositionScenario } from './microservicesDecomposition';
import { databaseFailoverScenario } from './databaseFailover';

export const allScenarios: Scenario[] = [
  trafficSpikeScenario,
  cloudStorageSecurityScenario,
  microservicesDecompositionScenario,
  databaseFailoverScenario,
];

export const getScenarioById = (id: string): Scenario | undefined => {
  return allScenarios.find((s) => s.scenarioId === id);
};

export const getScenariosByCategory = (category: string): Scenario[] => {
  return allScenarios.filter((s) => s.category === category);
};
