import { Scenario } from '../../types';

export const microservicesDecompositionScenario: Scenario = {
  scenarioId: 'system-design-microservices-01',
  title: 'Architecture Evolution: Monolith Bottlenecks vs Microservices Complexity',
  category: 'System Design',
  difficulty: 'Intermediate',
  estimatedMinutes: 15,
  learningObjectives: [
    'Evaluate architectural boundaries using Domain-Driven Design (DDD)',
    'Analyze operational overhead and distributed data consistency risks (Two-Phase Commit vs Saga)',
    'Avoid premature microservices decomposition that increases network latency without team velocity gains'
  ],
  prerequisiteConcepts: [
    'Monolithic vs Microservice Trade-offs',
    'Distributed Network Latency & Fallacies of Distributed Computing',
    'Eventual Consistency & Event-Driven Architecture'
  ],
  systemOverview: 'A ride-hailing company has a large monolithic application. As engineering expanded from 10 to 90 engineers, merge conflicts and deployment coordination became a massive bottleneck. The CTO proposes an immediate migration to 25 microservices.',
  initialStepId: 'step-1-decomposition-strategy',
  steps: {
    'step-1-decomposition-strategy': {
      stepId: 'step-1-decomposition-strategy',
      stepNumber: 1,
      totalSteps: 2,
      title: 'Decomposition Strategy & Architectural Boundary Design',
      problemDescription: 'The engineering team is struggling with weekly release trains. One junior engineer proposed instantly splitting the single PostgreSQL database into 25 independent databases and converting all internal function calls into synchronous REST API calls.',
      operationalContext: 'The core dispatch loop handles matching drivers with riders within 500 milliseconds. If inter-service network hops exceed 300ms, matching timeouts occur.',
      constraints: [
        'Ride booking transactions must never charge a rider without reserving a vehicle.',
        'Total dispatch round-trip latency budget is 500ms.',
        'Team of 90 engineers needs decoupled deploy cycles.'
      ],
      systemMetrics: {
        cpuUtilization: 'Monolith: 72%',
        memoryUtilization: 'Monolith: 68%',
        p99Latency: '410 ms',
        errorRate: '1.2% (Deploy queue blockage)',
        databaseIops: '54%'
      },
      diagramState: {
        nodes: [
          { id: 'monolith', label: 'Legacy Monolith (Deploy Bottleneck)', status: 'stressed', type: 'compute' },
          { id: 'db', label: 'Shared PostgreSQL DB', status: 'healthy', type: 'database' },
          { id: 'devs', label: '90 Engineers (Merge Conflicts)', status: 'stressed', type: 'users' }
        ],
        connections: [
          { from: 'devs', to: 'monolith', status: 'congested' },
          { from: 'monolith', to: 'db', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-big-bang-microservices',
          text: 'Perform an immediate "Big Bang" rewrite: extract 25 microservices simultaneously, each with synchronous REST endpoints calling one another in chains.',
          isOptimal: false,
          score: 20,
          operationalConsequences: 'A "Distributed Monolith" was created. Cascading synchronous HTTP calls bloated P99 latency to 2,800ms. If any single microservice failed, the entire checkout chain collapsed due to tight coupling.',
          tradeOffAnalysis: 'Synchronous REST chains between microservices multiply latency and square network failure probabilities without providing autonomy.',
          knowledgeGapIdentified: 'Distributed Monolith Anti-Pattern & Synchronous Coupling',
          systemImpact: {
            latency: 'critical',
            cost: 'significantly_increased',
            availability: 'degraded',
            security: 'unchanged'
          },
          nextStepId: 'step-2-distributed-consistency'
        },
        {
          id: 'opt-strangler-fig-pattern',
          text: 'Apply the Strangler Fig Pattern: incrementally carve out bounded contexts (e.g. Notifications & Billing first) using asynchronous event-driven messaging (Kafka/RabbitMQ) while keeping the core matching loop optimized.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'Independent services were rolled out with zero disruption to the revenue-generating core. Asynchronous event queues decoupled failures, keeping dispatch latency well within the 500ms SLA.',
          tradeOffAnalysis: 'Requires maintaining dual systems temporarily, but virtually eliminates catastrophic migration outages and isolates failures.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          },
          nextStepId: 'step-2-distributed-consistency'
        },
        {
          id: 'opt-keep-monolith-no-change',
          text: 'Do not make any architectural changes; instruct developers to write smaller pull requests.',
          isOptimal: false,
          score: 40,
          operationalConsequences: 'Organizational gridlock deepened. Deployments slowed to once every two weeks, and critical bug fixes were blocked by unrelated merge conflicts in the shared repository.',
          tradeOffAnalysis: 'While avoiding technical complexity, ignoring organizational scaling bottlenecks (Conway’s Law) strangles product delivery speed.',
          knowledgeGapIdentified: 'Conways Law & Team Scalability Dynamics',
          systemImpact: {
            latency: 'unchanged',
            cost: 'unchanged',
            availability: 'unchanged',
            security: 'unchanged'
          },
          nextStepId: 'step-2-distributed-consistency'
        }
      ],
      socraticFollowUp: {
        question: 'Why does Conway’s Law state that software architecture reflects the communication structure of the organization building it?',
        options: [
          {
            id: 'soc-conway-1',
            text: 'Because team boundaries dictate interface boundaries; independent product teams require autonomous deployables to avoid communication bottlenecks.',
            isCorrect: true,
            explanation: 'Correct! When 10 teams try to commit into one code package, the human coordination costs exceed the programming time. Microservices are primarily an organizational scaling tool, not a raw performance tool.'
          },
          {
            id: 'soc-conway-2',
            text: 'Because programming languages are legally owned by corporate entities.',
            isCorrect: false,
            explanation: 'Conway’s law is a sociological and architectural principle, not a legal one.'
          }
        ]
      },
      hints: [
        'Consider the Strangler Fig Pattern: how do senior architects replace legacy architectures without risky "all-or-nothing" rewrites?',
        'Evaluate the difference between synchronous HTTP call chains (which accumulate latency) versus asynchronous event messaging.'
      ],
      technicalConceptsExplained: [
        {
          concept: 'The Strangler Fig Application Pattern',
          summary: 'An architectural pattern where legacy functionality is incrementally replaced by new services until the old system is safely retired.',
          keyTakeaway: 'Never attempt a complete big-bang rewrite of a revenue-generating core when incremental strangler extraction is viable.'
        },
        {
          concept: 'Distributed Monolith Anti-Pattern',
          summary: 'Occurs when an application is split into multiple services that remain tightly coupled via synchronous REST calls and shared database tables.',
          keyTakeaway: 'Microservices with tight synchronous coupling have all the disadvantages of distributed systems with none of the benefits of a monolith.'
        }
      ]
    },
    'step-2-distributed-consistency': {
      stepId: 'step-2-distributed-consistency',
      stepNumber: 2,
      totalSteps: 2,
      title: 'Distributed Data Consistency & Transaction Management',
      problemDescription: 'With Billing and Ride-Matching separated into independent services with their own databases, an ACID database transaction can no longer span across both. How will you coordinate charging the rider and assigning the driver?',
      operationalContext: 'Network partitions occur periodically between cloud availability zones. If the payment service times out after the driver is reserved, the vehicle must be freed.',
      constraints: [
        'Cannot use blocking Two-Phase Commit (2PC) because it locks database rows across distributed networks, hurting throughput.',
        'Data consistency must guarantee no unpaid rides and no orphaned driver reservations.'
      ],
      systemMetrics: {
        cpuUtilization: '28%',
        memoryUtilization: '34%',
        p99Latency: '145 ms',
        errorRate: '0.01%',
        databaseIops: '22%'
      },
      diagramState: {
        nodes: [
          { id: 'orchestrator', label: 'Saga Orchestrator / Temporal', status: 'healthy', type: 'compute' },
          { id: 'payment', label: 'Payment Microservice', status: 'healthy', type: 'compute' },
          { id: 'driver', label: 'Driver Dispatch Service', status: 'healthy', type: 'compute' },
          { id: 'events', label: 'Event Bus (Kafka / PubSub)', status: 'healthy', type: 'network' }
        ],
        connections: [
          { from: 'orchestrator', to: 'payment', status: 'normal' },
          { from: 'orchestrator', to: 'driver', status: 'normal' },
          { from: 'payment', to: 'events', status: 'normal' },
          { from: 'driver', to: 'events', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-saga-pattern',
          text: 'Implement the Saga Pattern with Compensating Transactions (via orchestration or choreography) to ensure eventual consistency.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'Transactions execute as a sequence of local transactions. If the payment step fails, a compensating event is dispatched to release the reserved driver automatically, keeping systems consistent without distributed locks.',
          tradeOffAnalysis: 'Requires writing explicit compensating logic for failures, but maintains high availability and fault isolation during network hiccups.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          }
        },
        {
          id: 'opt-ignore-failures',
          text: 'Fire-and-forget: charge the credit card, and if reserving a driver fails, rely on customer service agents to manually issue refunds.',
          isOptimal: false,
          score: 15,
          operationalConsequences: 'Thousands of riders were charged without being picked up. Support queues were overwhelmed, leading to payment dispute chargebacks and reputational damage.',
          tradeOffAnalysis: 'Sacrificing transactional reliability for developer laziness creates massive operational debt.',
          knowledgeGapIdentified: 'Compensating Transactions & Failure Modes in Distributed Systems',
          systemImpact: {
            latency: 'unchanged',
            cost: 'increased',
            availability: 'degraded',
            security: 'compromised'
          }
        }
      ],
      socraticFollowUp: {
        question: 'What is a "Compensating Transaction" in the context of the Saga pattern?',
        options: [
          {
            id: 'soc-comp-1',
            text: 'An operation that semantically reverses the effects of a previously committed local transaction when a subsequent step in the business workflow fails.',
            isCorrect: true,
            explanation: 'Correct! For example, if Step 1 reserves inventory and Step 2 (payment) fails, the compensating transaction unreserves the inventory to restore business consistency.'
          },
          {
            id: 'soc-comp-2',
            text: 'A bonus payment given to on-call cloud engineers.',
            isCorrect: false,
            explanation: 'Compensating transactions are architectural rollback actions.'
          }
        ]
      },
      hints: [
        'Remember that in distributed computing, you cannot lock rows across multiple separate database servers without suffering severe performance degradation (Two-Phase Commit bottleneck).'
      ],
      technicalConceptsExplained: [
        {
          concept: 'The Saga Pattern (Orchestration vs Choreography)',
          summary: 'A design pattern for managing data consistency across microservices in distributed transaction scenarios without distributed locks.',
          keyTakeaway: 'Every step in a Saga must have a corresponding compensating transaction to roll back changes if downstream steps fail.'
        }
      ]
    }
  }
};
