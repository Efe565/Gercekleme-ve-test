import { Scenario } from '../../types';

export const databaseFailoverScenario: Scenario = {
  scenarioId: 'backend-resilience-01',
  title: 'Backend Resilience: Connection Pool Exhaustion & Database Failover',
  category: 'Backend Engineering',
  difficulty: 'Intermediate',
  estimatedMinutes: 12,
  learningObjectives: [
    'Diagnose database connection leaks and pool exhaustion in backend services',
    'Configure Circuit Breakers to prevent cascading failures across downstream dependencies',
    'Implement graceful fallback states during primary database failovers'
  ],
  prerequisiteConcepts: [
    'TCP Connection Handshakes & Connection Pools',
    'The Circuit Breaker Pattern (Closed, Open, Half-Open)',
    'Database Read-Write Splitting'
  ],
  systemOverview: 'A fintech banking API serves account balance requests and fund transfers. A transient network partition between the cloud availability zones causes the primary PostgreSQL database to initiate an automated failover to the standby replica.',
  initialStepId: 'step-1-conn-leak',
  steps: {
    'step-1-conn-leak': {
      stepId: 'step-1-conn-leak',
      stepNumber: 1,
      totalSteps: 2,
      title: 'Connection Pool Starvation & Cascading Thread Starvation',
      problemDescription: 'During an unexpected cloud hardware disruption, the primary database stalled. Instead of failing fast, backend Node/Go/Java worker threads blocked indefinitely waiting for SQL responses, consuming all memory and crashing the API gateways.',
      operationalContext: 'The backend connection pool was configured with "connectionTimeout: 0" (infinite wait) and "maxConnections: 200" per container with 40 containers running.',
      constraints: [
        'Users checking their balances should see their last known balance rather than a generic HTTP 500 error screen.',
        'No duplicate payments must be submitted when the database reconnects.'
      ],
      systemMetrics: {
        cpuUtilization: 'API Gateway: 98% (Worker thread lock)',
        memoryUtilization: 'API Gateway: 95% (OOM Crash Risk)',
        p99Latency: '30,000 ms (Timeout threshold)',
        errorRate: '68.2%',
        databaseIops: '0% (Primary Unreachable)'
      },
      diagramState: {
        nodes: [
          { id: 'clients', label: 'Mobile Banking Apps', status: 'stressed', type: 'users' },
          { id: 'api', label: 'API Instances (All 200/200 Conns Blocked)', status: 'down', type: 'compute' },
          { id: 'primary_db', label: 'Primary DB (Unresponsive / Failing Over)', status: 'down', type: 'database' },
          { id: 'standby_db', label: 'Standby DB (Ready to Promote)', status: 'healthy', type: 'database' }
        ],
        connections: [
          { from: 'clients', to: 'api', status: 'congested' },
          { from: 'api', to: 'primary_db', status: 'failed' },
          { from: 'primary_db', to: 'standby_db', status: 'congested' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-circuit-breaker',
          text: 'Introduce a Circuit Breaker with bounded connection acquisition timeouts (e.g. 2,000ms) and serve cached read replicas while the failover completes.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'The Circuit Breaker tripped to OPEN state after 5 consecutive failures, immediately fast-failing new requests in 2ms without holding memory threads. Cached balances were served with a "Degraded Mode" banner until the standby was promoted.',
          tradeOffAnalysis: 'Fast-failing protects the application containers from Out-Of-Memory crashes, ensuring the API is instantly ready to recover once the database is promoted.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          },
          nextStepId: 'step-2-pool-tuning'
        },
        {
          id: 'opt-increase-timeout',
          text: 'Increase connection timeouts to 60 seconds and increase pool size to 1,000 connections per container.',
          isOptimal: false,
          score: 15,
          operationalConsequences: 'This exacerbated the collapse. 40 containers opened up to 40,000 connection requests, which immediately overwhelmed the standby database the second it was promoted, causing a secondary crash.',
          tradeOffAnalysis: 'Increasing timeouts and pool sizes during an outage is a classic anti-pattern that amplifies thundering herd loads.',
          knowledgeGapIdentified: 'Connection Pool Sizing & Little’s Law',
          systemImpact: {
            latency: 'critical',
            cost: 'increased',
            availability: 'degraded',
            security: 'unchanged'
          },
          nextStepId: 'step-2-pool-tuning'
        }
      ],
      socraticFollowUp: {
        question: 'What are the three core states of the Circuit Breaker design pattern?',
        options: [
          {
            id: 'soc-cb-1',
            text: 'Closed (normal operation), Open (failures exceeded threshold, fast-fail without calling dependency), and Half-Open (trial requests to test recovery).',
            isCorrect: true,
            explanation: 'Correct! When failures spike, the breaker opens to protect the system. After a cooldown, it enters Half-Open to test if the backend service has healed.'
          },
          {
            id: 'soc-cb-2',
            text: 'Active, Idle, and Terminated.',
            isCorrect: false,
            explanation: 'Those are process lifecycle states, not circuit breaker states.'
          }
        ]
      },
      hints: [
        'Consider fail-fast principles: why is an immediate graceful failure far better for system health than hanging for 30 seconds?'
      ],
      technicalConceptsExplained: [
        {
          concept: 'The Circuit Breaker Pattern',
          summary: 'Prevents an application from repeatedly trying to execute an operation that is likely to fail, shielding threads from starvation.',
          keyTakeaway: 'Always configure bounded timeouts on network and database calls. Never leave timeouts set to infinite.'
        }
      ]
    },
    'step-2-pool-tuning': {
      stepId: 'step-2-pool-tuning',
      stepNumber: 2,
      totalSteps: 2,
      title: 'Database Failover Promotion & Pool Sizing',
      problemDescription: 'The standby database has been promoted to Primary. Now we must safely reconnect the API containers without knocking the new primary offline.',
      operationalContext: 'The new primary database has 16 vCPUs and can comfortably sustain 150 concurrent active queries.',
      constraints: [
        'Ensure the new primary does not experience connection starvation.'
      ],
      systemMetrics: {
        cpuUtilization: 'API Gateway: 22%',
        memoryUtilization: 'API Gateway: 30%',
        p99Latency: '65 ms',
        errorRate: '0.00%',
        databaseIops: '18%'
      },
      diagramState: {
        nodes: [
          { id: 'clients', label: 'Mobile Banking Apps', status: 'healthy', type: 'users' },
          { id: 'api', label: 'API Instances (Pooled via PgBouncer)', status: 'healthy', type: 'compute' },
          { id: 'proxy', label: 'Database Proxy / PgBouncer', status: 'healthy', type: 'network' },
          { id: 'promoted_db', label: 'Promoted Primary DB', status: 'healthy', type: 'database' }
        ],
        connections: [
          { from: 'clients', to: 'api', status: 'normal' },
          { from: 'api', to: 'proxy', status: 'normal' },
          { from: 'proxy', to: 'promoted_db', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-pgbouncer-proxy',
          text: 'Deploy an intermediate connection pooler (e.g. PgBouncer / RDS Proxy) with exponential backoff and randomized jitter on client reconnections.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'PgBouncer multiplexed 8,000 application connection handles into 100 efficient physical PostgreSQL server connections. Randomized jitter prevented thundering herd reconnection spikes, restoring full performance.',
          tradeOffAnalysis: 'Adds an architectural proxy hop (<1ms), but completely immunizes the database from client connection scaling limits.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          }
        }
      ],
      socraticFollowUp: {
        question: 'Why is adding randomized "jitter" crucial when implementing exponential backoff for database reconnection?',
        options: [
          {
            id: 'soc-jit-1',
            text: 'Without jitter, all disconnected clients retry at the exact same synchronized intervals, creating repeating wave-like traffic spikes that crash the recovering server.',
            isCorrect: true,
            explanation: 'Exactly! Jitter spreads the retry attempts smoothly across time, breaking up the synchronized thundering herd wave.'
          },
          {
            id: 'soc-jit-2',
            text: 'Jitter encrypts the database password.',
            isCorrect: false,
            explanation: 'Jitter is a mathematical randomization offset, not an encryption cipher.'
          }
        ]
      },
      hints: [
        'Think about what happens when 500 disconnected servers all retry reconnecting at second 5, second 10, second 20 simultaneously.'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Connection Pooling with Multiplexing Proxies',
          summary: 'Tools like PgBouncer or AWS RDS Proxy maintain a fixed pool of server connections and multiplex thousands of client connections onto them.',
          keyTakeaway: 'More connections does not equal faster queries; CPU core saturation determines true database throughput.'
        }
      ]
    }
  }
};
