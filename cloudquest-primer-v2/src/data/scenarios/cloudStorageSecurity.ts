import { Scenario } from '../../types';

export const cloudStorageSecurityScenario: Scenario = {
  scenarioId: 'security-iam-01',
  title: 'Cloud Security Incident: S3/GCS Bucket Public Leak & Over-Permissioned IAM',
  category: 'Cloud Operations & Security',
  difficulty: 'Intermediate',
  estimatedMinutes: 14,
  learningObjectives: [
    'Apply the Principle of Least Privilege to Cloud IAM roles and policies',
    'Remediate publicly exposed storage buckets containing Personally Identifiable Information (PII)',
    'Implement automated secret scanning and infrastructure-as-code guardrails'
  ],
  prerequisiteConcepts: [
    'IAM Roles, Policies & Service Accounts',
    'Object Storage Bucket ACLs & Public Access Blocks',
    'Access Key Rotation & Auditing'
  ],
  systemOverview: 'A fintech startup operates a document processing service. A third-party security researcher reports that customer identification scans and tax documents are downloadable without authentication via an exposed cloud storage bucket.',
  initialStepId: 'step-1-containment',
  steps: {
    'step-1-containment': {
      stepId: 'step-1-containment',
      stepNumber: 1,
      totalSteps: 2,
      title: 'Incident Containment & Exposure Mitigation',
      problemDescription: 'Security telemetry confirms that the storage bucket "fintech-customer-kyc-docs-prod" has public read permissions enabled via an overly permissive bucket policy ("Principal": "*", "Action": "s3:GetObject"). In addition, an engineer committed an AWS/GCP access key with AdministratorAccess to a public GitHub repo.',
      operationalContext: 'The company is under SOC2 and GDPR compliance. Customer documents have been accessible for approximately 36 hours. Regulators require an immediate containment protocol.',
      constraints: [
        'Must contain the leak within 10 minutes without breaking customer onboarding uploads for legitimate verified users.',
        'Must preserve forensic audit logs for regulatory breach reporting.'
      ],
      systemMetrics: {
        cpuUtilization: 'Normal (12%)',
        memoryUtilization: 'Normal (22%)',
        p99Latency: '85 ms',
        errorRate: '0% (Exfiltration active)',
        databaseIops: 'Normal (15%)'
      },
      diagramState: {
        nodes: [
          { id: 'attacker', label: 'Public Internet / Unauthenticated Scrapers', status: 'stressed', type: 'security' },
          { id: 'bucket', label: 'Storage Bucket (Public Read ALLOWED)', status: 'down', type: 'storage' },
          { id: 'iam', label: 'IAM Role (AdminAccess Key Leaked)', status: 'down', type: 'security' },
          { id: 'api', label: 'Document API Service', status: 'healthy', type: 'compute' }
        ],
        connections: [
          { from: 'attacker', to: 'bucket', status: 'failed' },
          { from: 'attacker', to: 'iam', status: 'failed' },
          { from: 'api', to: 'bucket', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-sec-1-delete-bucket',
          text: 'Immediately delete the entire storage bucket to erase any trace of the data exposure.',
          isOptimal: false,
          score: 10,
          operationalConsequences: 'Deleting the bucket permanently destroyed millions of legitimate customer legal documents, destroyed the chain of custody needed for forensic analysis, and completely halted production business operations.',
          tradeOffAnalysis: 'Panicked deletion creates catastrophic data loss and violates legal obligations to preserve audit logs during a security incident.',
          knowledgeGapIdentified: 'Incident Response Protocols & Forensic Preservation',
          systemImpact: {
            latency: 'unchanged',
            cost: 'unchanged',
            availability: 'degraded',
            security: 'compromised'
          },
          nextStepId: 'step-2-remediation-suboptimal'
        },
        {
          id: 'opt-sec-2-isolate-and-rotate',
          text: 'Enable account-level "Block Public Access" on the bucket, invalidate/delete the compromised IAM access key, and inspect CloudTrail/Audit logs for unauthorized access IP addresses.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'Public access was instantly cut off without touching existing objects. The compromised administrator key was deactivated, and audit logs revealed exactly 14 IP addresses that downloaded files, providing clear scope for breach notification.',
          tradeOffAnalysis: 'Enabling Block Public Access guarantees no public read while internal signed URL access continues functioning for authenticated API calls.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'unchanged',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          },
          nextStepId: 'step-2-remediation-optimal'
        },
        {
          id: 'opt-sec-3-rename-bucket',
          text: 'Rename the bucket to a secret random name so attackers can no longer find it.',
          isOptimal: false,
          score: 25,
          operationalConsequences: 'Cloud storage bucket names cannot simply be renamed; they must be re-created and objects copied, during which the compromised IAM key could still access everything regardless of bucket name.',
          tradeOffAnalysis: 'Security through obscurity fails when the attacker holds leaked administrative credentials.',
          knowledgeGapIdentified: 'Security through Obscurity Anti-pattern vs Identity Governance',
          systemImpact: {
            latency: 'critical',
            cost: 'increased',
            availability: 'degraded',
            security: 'compromised'
          },
          nextStepId: 'step-2-remediation-suboptimal'
        }
      ],
      socraticFollowUp: {
        question: 'Why should backend applications use Short-Lived Pre-Signed URLs instead of making buckets publicly readable when users upload files?',
        options: [
          {
            id: 'soc-sec-1',
            text: 'Pre-signed URLs grant temporary, cryptographically signed write/read tokens with strict expiration (e.g. 15 minutes) without exposing bucket credentials or public access.',
            isCorrect: true,
            explanation: 'Correct! Pre-signed URLs delegate temporary permission to the client browser directly, eliminating the risk of public exposure and bypassing backend API bandwidth.'
          },
          {
            id: 'soc-sec-2',
            text: 'Because pre-signed URLs bypass cloud billing fees.',
            isCorrect: false,
            explanation: 'Data transfer and API request fees still apply to pre-signed URL operations.'
          }
        ]
      },
      hints: [
        'Differentiate between object availability and public exposure: can you block anonymous access while keeping internal application access active?',
        'Remember that an active leaked API key can perform any action allowed by its IAM policy until revoked.'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Principle of Least Privilege (PoLP)',
          summary: 'A user, service, or program must be given only the bare minimum permissions necessary to perform its specific task, and no more.',
          keyTakeaway: 'Never grant AdministratorAccess or wildcards ("*") to application service accounts or developer personal access keys.'
        },
        {
          concept: 'Storage Pre-signed URLs & Access Boundaries',
          summary: 'Pre-signed URLs allow an application backend to grant time-limited, scoped access to private bucket objects without making the bucket public.',
          keyTakeaway: 'Always keep cloud storage buckets strictly private with Account-Level Public Access Block enabled.'
        }
      ]
    },
    'step-2-remediation-optimal': {
      stepId: 'step-2-remediation-optimal',
      stepNumber: 2,
      totalSteps: 2,
      title: 'Architectural Hardening & Guardrails',
      problemDescription: 'The immediate leak is plugged. Now, leadership demands proactive guardrails to ensure credentials are never leaked to source control again, and developers cannot inadvertently make buckets public in the future.',
      operationalContext: 'The team uses GitHub for source code and Terraform for infrastructure provisioning across 4 environments.',
      constraints: [
        'Must integrate into existing CI/CD pipelines without slowing down standard deploy velocity.'
      ],
      systemMetrics: {
        cpuUtilization: '15%',
        memoryUtilization: '24%',
        p99Latency: '82 ms',
        errorRate: '0.00%',
        databaseIops: '12%'
      },
      diagramState: {
        nodes: [
          { id: 'git', label: 'GitHub CI/CD (Secret Scanner & GitGuardian)', status: 'healthy', type: 'compute' },
          { id: 'terraform', label: 'Terraform OIDC (No Static Keys)', status: 'healthy', type: 'security' },
          { id: 'bucket_hardened', label: 'KMS-Encrypted Storage (Public Block ON)', status: 'healthy', type: 'storage' },
          { id: 'guardduty', label: 'CloudTrail & Anomaly Detection', status: 'healthy', type: 'security' }
        ],
        connections: [
          { from: 'git', to: 'terraform', status: 'normal' },
          { from: 'terraform', to: 'bucket_hardened', status: 'normal' },
          { from: 'guardduty', to: 'bucket_hardened', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-sec-harden-oidc',
          text: 'Adopt OIDC Short-Lived Role Federation (eliminate static long-lived keys), enforce pre-commit secret scanners, and deploy SCP / Organization Policies preventing public bucket creation.',
          isOptimal: true,
          score: 100,
          operationalConsequences: 'Static credentials are eliminated from developers machines. Any commit containing a secret is rejected at the Git hook, and cloud accounts disallow public buckets by organization-level policy.',
          tradeOffAnalysis: 'Requires initial setup of GitHub Actions OIDC providers, but completely neutralizes the root cause of 90% of cloud credential leaks.',
          knowledgeGapIdentified: undefined,
          systemImpact: {
            latency: 'unchanged',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          }
        },
        {
          id: 'opt-sec-manual-review',
          text: 'Require developers to send an email to the lead engineer before pushing any code to GitHub.',
          isOptimal: false,
          score: 30,
          operationalConsequences: 'Manual reviews created an intolerable bottleneck that engineers quickly bypassed via force pushes, and human reviewers missed encoded API keys within days.',
          tradeOffAnalysis: 'Manual human gatekeeping is error-prone and unscalable compared to automated cryptographic guardrails.',
          knowledgeGapIdentified: 'Automated DevSecOps vs Manual Checklists',
          systemImpact: {
            latency: 'unchanged',
            cost: 'increased',
            availability: 'degraded',
            security: 'degraded' as any
          }
        }
      ],
      socraticFollowUp: {
        question: 'What is the main security advantage of OpenID Connect (OIDC) identity federation over static IAM user access keys in CI/CD?',
        options: [
          {
            id: 'soc-oidc-1',
            text: 'OIDC issues temporary credentials valid for minutes with zero static secrets stored in repository environment variables.',
            isCorrect: true,
            explanation: 'Exactly! OIDC exchanges a cryptographic JWT token from GitHub/GitLab for temporary cloud STS credentials, meaning there are no permanent secrets in the repo to leak.'
          },
          {
            id: 'soc-oidc-2',
            text: 'OIDC makes API calls run 50% faster.',
            isCorrect: false,
            explanation: 'OIDC improves security and key rotation, not execution speed.'
          }
        ]
      },
      hints: [
        'Look at modern CI/CD best practices: why are companies deprecating long-lived secret tokens in favor of Workload Identity Federation?'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Workload Identity & OIDC Federation',
          summary: 'Cloud providers allow CI/CD pipelines to authenticate directly using short-lived OpenID Connect tokens rather than long-lived API keys.',
          keyTakeaway: 'Never store static AWS_ACCESS_KEY_ID or GCP Service Account JSON keys in GitHub secrets if OIDC is available.'
        }
      ]
    },
    'step-2-remediation-suboptimal': {
      stepId: 'step-2-remediation-suboptimal',
      stepNumber: 2,
      totalSteps: 2,
      title: 'Emergency Service Restoration & Forensic Audit',
      problemDescription: 'Customer onboarding is failing because the storage tier is corrupted. Leadership is assembling an emergency war-room to restore data backups and establish a baseline of what customer data was exfiltrated.',
      operationalContext: 'Backup snapshots from 24 hours ago exist, but 12 hours of customer identity submissions must be recovered or re-requested.',
      constraints: [
        'Must comply with 72-hour regulatory breach disclosure notifications.'
      ],
      systemMetrics: {
        cpuUtilization: '10%',
        memoryUtilization: '20%',
        p99Latency: '450 ms (Errors elevated)',
        errorRate: '45.0% (Missing upload destinations)',
        databaseIops: '10%'
      },
      diagramState: {
        nodes: [
          { id: 'backup', label: 'Cold Storage Backup Snapshot', status: 'stressed', type: 'storage' },
          { id: 'audit', label: 'Forensic CloudTrail Parser', status: 'healthy', type: 'security' },
          { id: 'app', label: 'Onboarding API (Restricted Mode)', status: 'stressed', type: 'compute' }
        ],
        connections: [
          { from: 'backup', to: 'app', status: 'congested' },
          { from: 'audit', to: 'app', status: 'normal' }
        ]
      },
      decisionOptions: [
        {
          id: 'opt-sec-restore-and-disclose',
          text: 'Restore the bucket from cold backups with encryption at rest, enable Object Versioning with MFA Delete, and generate a forensic IP audit for the legal breach disclosure.',
          isOptimal: true,
          score: 80,
          operationalConsequences: 'The storage tier was safely reconstituted with immutability protection, and accurate forensic evidence was handed to legal counsel.',
          tradeOffAnalysis: 'Restoration takes operational effort, but establishing immutable versions and MFA delete prevents rogue deletions in the future.',
          knowledgeGapIdentified: 'Data Immutability & Disaster Recovery',
          systemImpact: {
            latency: 'reduced',
            cost: 'unchanged',
            availability: 'improved',
            security: 'improved'
          }
        }
      ],
      socraticFollowUp: {
        question: 'Why should sensitive production cloud storage buckets have Object Versioning and MFA Delete enabled?',
        options: [
          {
            id: 'soc-ver-1',
            text: 'It prevents accidental or malicious deletion of objects by requiring multi-factor authentication tokens to delete previous versions.',
            isCorrect: true,
            explanation: 'Correct! MFA Delete ensures that even if an attacker or panicked engineer gets credentials, they cannot wipe historical versions without a hardware MFA token.'
          },
          {
            id: 'soc-ver-2',
            text: 'It automatically translates documents into multiple languages.',
            isCorrect: false,
            explanation: 'Object versioning preserves file history, not file translation.'
          }
        ]
      },
      hints: [
        'Consider defense-in-depth: what protection stops someone with valid write permissions from permanently destroying data?'
      ],
      technicalConceptsExplained: [
        {
          concept: 'Immutability & MFA Delete',
          summary: 'Enforcing Object Lock, Versioning, and MFA Delete protects mission-critical compliance data against ransomware and rogue insider deletion.',
          keyTakeaway: 'Always enable versioning and lifecycle locks for compliance-grade customer storage.'
        }
      ]
    }
  }
};
