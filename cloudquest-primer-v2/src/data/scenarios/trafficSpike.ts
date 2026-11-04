import { Scenario } from '../../types';

export const trafficSpikeScenario: Scenario = {
  scenarioId: 'traffic-spike-01',
  title: 'Traffic Spike: Your Application Is Becoming Unresponsive',
  category: 'System Design',
  difficulty: 'Beginner',
  estimatedMinutes: 12,
  learningObjectives: [
    'Perform root-cause observability triage during high-traffic latency spikes',
    'Evaluate architectural trade-offs between horizontal scaling, caching, and connection pooling',
    'Avoid reactionary, expensive anti-patterns (e.g. blanket over-provisioning or blind restarts)'
  ],
  prerequisiteConcepts: [
    'Client-Server Architecture',
    'HTTP Response Latencies & Timeouts',
    'Relational Database Connections'
  ],
  systemOverview: 'A multi-tier e-commerce application serving 45,000 requests/minute. Client traffic passes through an Application Load Balancer to a Node.js API cluster backed by a PostgreSQL primary database.',
  initialStepId: 'step-1-triage',
  steps: {
    'step-1-triage': {
      stepId: 'step-1-triage',
      stepNumber: 1,
      totalSteps: 2,
      title: 'Initial Incident Triage & Telemetry Assessment',
      problemDescription: 'An e-commerce flash sale launched 10 minutes ago. Customer response times surged from 120ms to over 8,400ms. Over 18% of requests are timing out with HTTP 504 Gateway Timeout errors, and the customer checkout queue is backing up.',
      operationalContext: 'Marketing launched a promotional campaign without coordinating an autoscaling schedule with the platform team. Financial transactions are pending in payment gateways.',
      constraints: [
        'Production downtime costs approximately $4,200 per minute during sales events.',
        'Payment gateway authentication tokens must remain strictly encrypted and validated.',
        'Infrastructure budget cap prevents indefinite horizontal over-provisioning.'
      ],
      systemMetrics: {
        cpuUtilization: 'API Nodes: 38% | DB Server: 94%',
        memoryUtilization: 'API Nodes: 45% | DB Server: 88%',
        p99Latency: '8,420 ms (Normal baseline: 140 ms)',
        errorRate: '18.4% (HTTP 504 Gateway Timeout)',
        databaseIops: '98% capacity (Maxed connection pool at 500/500)'
      },
      diagramState: {
        nodes: [
          { id: 'clients', label: 'Flash Sale Clients (45k rpm)', status: 'stressed', type: 'users' },
          { id: 'alb', label: 'Cloud Load Balancer', status: 'healthy', type: 'network' },
          { id: 'api_cluster', label: 'Node.js App Nodes (CPU 38%)', status: 'healthy', type: 'compute' },
          { id: 'postgres', label: 'PostgreSQL DB (Conn: 500/500, IOPS 98%)', status: 'down', type: 'database' },
          { id: 'cache', label: 'Redis Cache (Currently Bypassed)', status: 'stressed', type: 'cache' }
        ],
        connections: [
          { from: 'clients', to: 'alb', status: 'congested' },
          { from: 'alb', to: 'api_cluster', status: 'normal' },
          { from: 'api_cluster', to: 'postgres', status: 'congested' },
          { from: 'api_cluster', to: 'cache', status: 'failed' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-a-blanket-scale',
          text: 'Immediately increase the capacity of every infrastructure component across the board.',
          isOptimal: false,
          score: 45,
          operationalConsequences: 'Scaling every tier quadrupled cloud compute costs immediately. However, adding more web servers actually exacerbated the database lock contention and connection pool exhaustion, causing further cascade failures.',
          tradeOffAnalysis: 'Blindly scaling upstream tiers when the downstream bottleneck is database contention increases concurrency pressure on the database lock table without relieving throughput.',
          knowledgeGapIdentified: 'Bottleneck Identification & Resource Dependency Chains',
          systemImpact: {
            latency: 'critical',
            cost: 'significantly_increased',
            availability: 'degraded',
            security: 'unchanged'
          },
          nextStepId: 'step-2-resolution-suboptimal'
        },
        {
          id: 'opt-b-inspect-telemetry',
          text: 'Inspect application metrics, distributed traces, response times, and database query utilization to identify the specific bottleneck.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'Distributed APM metrics revealed that 92% of request time is spent waiting on PostgreSQL read locks for identical catalog inventory queries that could be cached in Redis.',
          tradeOffAnalysis: 'Taking 60 seconds to inspect telemetry prevents expensive erroneous scaling and pinpointed the exact saturated resource (read connection pool).',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'unchanged'
          },
          nextStepId: 'step-2-resolution-optimal'
        },
        {
          id: 'opt-c-blind-restart',
          text: 'Restart the entire application cluster immediately without investigating root cause.',
          isOptimal: false,
          score: 15,
          operationalConsequences: 'Restarting severed in-flight checkout transactions, resulting in abandoned shopping carts and duplicate customer credit card charges. When the pods restarted, the pent-up incoming traffic hit simultaneously (Thundering Herd), crashing the DB instantly.',
          tradeOffAnalysis: 'Restarts do not clear systemic architectural load; they induce cold-start overhead and connection thrashing.',
          knowledgeGapIdentified: 'Incident Management & Thundering Herd Phenomena',
          systemImpact: {
            latency: 'critical',
            cost: 'unchanged',
            availability: 'degraded',
            security: 'unchanged'
          },
          nextStepId: 'step-2-resolution-suboptimal'
        },
        {
          id: 'opt-d-disable-auth',
          text: 'Temporarily disable authentication and token verification to reduce request processing overhead.',
          isOptimal: false,
          score: 0,
          operationalConsequences: 'Disabling authentication allowed anonymous users to place orders on other users accounts, triggering an immediate security compromise and severe regulatory compliance violation (PCI-DSS & GDPR). Furthermore, auth compute was only 3% of latency.',
          tradeOffAnalysis: 'Security controls should never be disabled to mask downstream database performance bottlenecks.',
          knowledgeGapIdentified: 'Cloud Security Governance & Isolation of Concerns',
          systemImpact: {
            latency: 'unchanged',
            cost: 'unchanged',
            availability: 'degraded',
            security: 'compromised'
          },
          nextStepId: 'step-2-resolution-suboptimal'
        }
      ],
      socraticFollowUp: {
        question: 'Why does adding more web application servers often worsen system latency when the database is the primary bottleneck?',
        options: [
          {
            id: 'soc-1',
            text: 'Because web servers consume all available network subnet IP addresses in the VPC.',
            isCorrect: false,
            explanation: 'Subnet exhaustion is rare and produces network allocation errors rather than database lock waiting states.'
          },
          {
            id: 'soc-2',
            text: 'Because more web application instances open additional database connections, intensifying connection pool lock contention and disk I/O thrashing.',
            isCorrect: true,
            explanation: 'Correct! Each new application container establishes a pool of database connections. When the database CPU or disk IOPS is maxed out, additional connections increase context-switching overhead and transaction serialization locks.'
          },
          {
            id: 'soc-3',
            text: 'Because HTTP load balancers refuse to distribute traffic to clusters with more than 10 instances.',
            isCorrect: false,
            explanation: 'Modern cloud load balancers handle thousands of backend target instances with ease.'
          }
        ]
      },
      hints: [
        'Check the CPU and IOPS metrics in the telemetry dashboard above: notice the vast disparity between API Node CPU (38%) and DB Server IOPS (98%).',
        'Consider Amdahls law and dependency bottlenecks: optimizing or scaling a component that is not the bottleneck yields negligible latency benefits.'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Evidence-Based Triage vs Shotgun Debugging',
          summary: 'In cloud engineering, "shotgun debugging" (restarting things randomly or scaling everything) typically compounds failures. Observability telemetry (metrics, logs, traces) must guide interventions.',
          keyTakeaway: 'Always verify which layer in the call graph is saturated before changing infrastructure scale.'
        },
        {
          concept: 'Connection Pooling & Database Saturation',
          summary: 'Relational databases have finite connection and concurrency limits. As client connections rise, query queueing increases exponentially.',
          keyTakeaway: 'Protect relational databases with caching layers (e.g. Redis) or connection proxies (e.g. PgBouncer / RDS Proxy).'
        }
      ]
    },
    'step-2-resolution-optimal': {
      stepId: 'step-2-resolution-optimal',
      stepNumber: 2,
      totalSteps: 2,
      title: 'Targeted Remediation & Architectural Hardening',
      problemDescription: 'Telemetry confirms that 85% of queries hit the database for identical, read-heavy product catalog and inventory lookup endpoints. How should we restore fast response times and harden the architecture for the remainder of the flash sale?',
      operationalContext: 'The Redis caching cluster is currently provisioned but has a low hit-rate (12%) because the application was directly querying Postgres for live inventory counts.',
      constraints: [
        'Sale is active; remediation must be deployed with zero database downtime.',
        'Inventory counts must not allow overselling beyond actual warehouse stock.'
      ],
      systemMetrics: {
        cpuUtilization: 'API Nodes: 42% | DB Server: 52% (Post-cache)',
        memoryUtilization: 'API Nodes: 48% | DB Server: 60%',
        p99Latency: '115 ms (Target: < 200 ms)',
        errorRate: '0.02% (Healthy)',
        databaseIops: '38% capacity'
      },
      diagramState: {
        nodes: [
          { id: 'clients', label: 'Flash Sale Clients (45k rpm)', status: 'healthy', type: 'users' },
          { id: 'alb', label: 'Cloud Load Balancer', status: 'healthy', type: 'network' },
          { id: 'api_cluster', label: 'Node.js App Nodes', status: 'healthy', type: 'compute' },
          { id: 'cache', label: 'Redis Cache (Cache-Aside, 94% hit rate)', status: 'healthy', type: 'cache' },
          { id: 'postgres', label: 'PostgreSQL DB (Replica Offloaded)', status: 'healthy', type: 'database' }
        ],
        connections: [
          { from: 'clients', to: 'alb', status: 'normal' },
          { from: 'alb', to: 'api_cluster', status: 'normal' },
          { from: 'api_cluster', to: 'cache', status: 'normal' },
          { from: 'api_cluster', to: 'postgres', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-2a-cache-aside-and-replicas',
          text: 'Implement Cache-Aside with Redis for product catalogs and route read queries to a PostgreSQL Read Replica.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'Database CPU utilization dropped from 94% down to 38%. P99 latency recovered to 115ms. The Redis cache absorbed 91% of read requests, freeing database IOPS for critical checkout writes.',
          tradeOffAnalysis: 'Cache invalidation logic requires careful TTL configuration to prevent stale inventory display, but resolves 90% of load with minimal cost.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          }
        },
        {
          id: 'opt-2b-vertical-upgrade-only',
          text: 'Perform an immediate vertical instance type upgrade on the primary database server.',
          isOptimal: false,
          score: 55,
          operationalConsequences: 'Upgrading the primary instance required a 4-minute failover interruption during peak sale hours, dropping 14,000 active customer sessions. While it gave higher IOPS, it didn’t solve underlying query inefficiency.',
          tradeOffAnalysis: 'Vertical scaling involves maintenance downtime and has steep exponential cost curves compared to caching.',
          knowledgeGapIdentified: 'Read-Replica Architecture vs Vertical Database Scaling',
          systemImpact: {
            latency: 'reduced',
            cost: 'increased',
            availability: 'degraded',
            security: 'unchanged'
          }
        }
      ],
      socraticFollowUp: {
        question: 'When using read replicas with asynchronous replication during a flash sale, what concurrency risk must engineers account for?',
        options: [
          {
            id: 'soc-2-1',
            text: 'Replication lag may cause a user to see an item as available right after another buyer purchased the last unit.',
            isCorrect: true,
            explanation: 'Exactly! Asynchronous replication has a small replication lag. Final inventory decrement writes must be validated against the primary database with row locks or atomic counters.'
          },
          {
            id: 'soc-2-2',
            text: 'Read replicas reject SSL/TLS connections.',
            isCorrect: false,
            explanation: 'Read replicas support identical encryption and TLS standards as primary databases.'
          }
        ]
      },
      hints: [
        'Differentiate between Read operations (which can be distributed or cached) and Write operations (which require strict ACID consistency).'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Cache-Aside Pattern (Lazy Loading)',
          summary: 'The application queries the cache first. If a cache miss occurs, it queries the database, writes the result to cache with a TTL, and returns the response.',
          keyTakeaway: 'Effective caching protects the database from repeated identical reads during high-concurrency spikes.'
        }
      ]
    },
    'step-2-resolution-suboptimal': {
      stepId: 'step-2-resolution-suboptimal',
      stepNumber: 2,
      totalSteps: 2,
      title: 'Incident Recovery & System Stabilization',
      problemDescription: 'The previous action destabilized the cluster. Customers are complaining on social media and error rates remain unacceptable. How will you recover stability before company management declares a major outage?',
      operationalContext: 'Multiple duplicate server processes were spawned, and the database connection pool is locked in deadlock states.',
      constraints: [
        'Must stabilize the system without data loss or transaction corruption.'
      ],
      systemMetrics: {
        cpuUtilization: 'API Nodes: 70% | DB Server: 99%',
        memoryUtilization: 'API Nodes: 80% | DB Server: 96%',
        p99Latency: '11,200 ms',
        errorRate: '34.2%',
        databaseIops: '100% (Saturated)'
      },
      diagramState: {
        nodes: [
          { id: 'clients', label: 'Stressed Clients', status: 'stressed', type: 'users' },
          { id: 'alb', label: 'Rate-Limiting ALB', status: 'stressed', type: 'network' },
          { id: 'api_cluster', label: 'App Nodes (Struggling)', status: 'stressed', type: 'compute' },
          { id: 'postgres', label: 'PostgreSQL DB (Deadlocked)', status: 'down', type: 'database' }
        ],
        connections: [
          { from: 'clients', to: 'alb', status: 'congested' },
          { from: 'alb', to: 'api_cluster', status: 'failed' },
          { from: 'api_cluster', to: 'postgres', status: 'failed' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-sub-drain-and-cache',
          text: 'Apply emergency rate limiting / queueing at the Load Balancer, kill idle database connections via PgBouncer, and enable Redis cache-aside.',
          isOptimal: true,
          score: 85,
          operationalConsequences: 'Gracefully shedding non-critical traffic allowed the database to clear pending lock queues. Within 3 minutes, error rates dropped and response times normalized.',
          tradeOffAnalysis: 'Rate limiting returns HTTP 429 for a portion of users, but preserves system integrity for active shoppers rather than failing completely for 100% of users.',
          knowledgeGapIdentified: 'Graceful Degradation & Backpressure Mechanisms',
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'unchanged'
          }
        },
        {
          id: 'opt-sub-delete-records',
          text: 'Truncate non-essential audit tables on the primary database to free up disk IOPS.',
          isOptimal: false,
          score: 10,
          operationalConsequences: 'Truncating tables held exclusive ACCESS EXCLUSIVE metadata locks on the database catalog, completely freezing all read and write queries and worsening the outage.',
          tradeOffAnalysis: 'DDL operations during an active incident introduce catastrophic catalog locks.',
          knowledgeGapIdentified: 'Database Lock Hierarchy and DDL in Production',
          systemImpact: {
            latency: 'critical',
            cost: 'unchanged',
            availability: 'down' as any,
            security: 'compromised'
          }
        }
      ],
      socraticFollowUp: {
        question: 'What is the purpose of HTTP 429 (Too Many Requests) and client-side backoff during an overload condition?',
        options: [
          {
            id: 'soc-sub-1',
            text: 'It signals to client applications to pace requests and apply exponential jitter, allowing the backend to recover without catastrophic failure.',
            isCorrect: true,
            explanation: 'Precisely! Backpressure and rate-limiting allow an overloaded system to gracefully degrade instead of undergoing a total collapse.'
          },
          {
            id: 'soc-sub-2',
            text: 'It permanently bans the IP addresses of slow clients.',
            isCorrect: false,
            explanation: 'Rate limiting is temporary protective throttling, not an IP blacklist.'
          }
        ]
      },
      hints: [
        'Look into "Load Shedding" and "Backpressure": it is better to serve 70% of requests smoothly with 30% queued than to crash and serve 0% of requests.'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Load Shedding & Graceful Degradation',
          summary: 'When demand exceeds maximum capacity, systems must deliberately shed load (reject excess requests with 429 or 503) to ensure existing work finishes in bounded time.',
          keyTakeaway: 'Without load shedding, queue lengths grow unboundedly and latency approaches infinity for all users.'
        }
      ]
    }
  }
};
