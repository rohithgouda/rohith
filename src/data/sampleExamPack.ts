import type { ExamCategory, ExamPattern, SampleDocumentInput } from '../types.ts';

export interface SampleExamPreset {
  id: string;
  label: string;
  examName: string;
  examCategory: ExamCategory;
  subjectName: string;
  upcomingYear: number;
  examPattern: ExamPattern;
  documents: SampleDocumentInput[];
}

export const SAMPLE_EXAM_PRESETS: SampleExamPreset[] = [
  {
    id: 'gate_cs_os',
    label: 'GATE CS — Operating Systems (2021–2025 PYQs + Syllabus)',
    examName: 'GATE Computer Science & Information Technology',
    examCategory: 'Competitive Exam',
    subjectName: 'Operating Systems',
    upcomingYear: 2027,
    examPattern: 'Mixed Pattern',
    documents: [
      {
        role: 'syllabus',
        fileName: 'GATE_CS_Official_Syllabus_2027.txt',
        content: `GATE CS OFFICIAL SYLLABUS - OPERATING SYSTEMS
Unit 1: Process Management & CPU Scheduling (Weightage: 22%)
- Processes, threads, inter-process communication, context switching
- CPU scheduling algorithms: FCFS, SJF, SRTF, Round Robin, Multilevel Feedback Queue
Unit 2: Process Synchronization & Deadlocks (Weightage: 26%)
- Critical section problem, Peterson's solution, Semaphores, Monitors, Classical problems (Producer-Consumer, Dining Philosophers)
- Deadlock characterization, Resource Allocation Graph, Banker's Algorithm, Deadlock prevention & detection
Unit 3: Memory Management & Virtual Memory (Weightage: 28%)
- Contiguous allocation, Paging, Multi-level Page Tables, TLB effective memory access time
- Page replacement algorithms (FIFO, Optimal, LRU, Clock), Thrashing, Working Set Model
Unit 4: File Systems, I/O & Disk Scheduling (Weightage: 14%)
- File allocation methods, Inode structure (UNIX indexed allocation), Disk scheduling (SSTF, SCAN, C-SCAN)
Unit 5: Virtualization & Kernel Isolation [NEWLY INTRODUCED 2026-2027] (Weightage: 10%)
- Type-1 vs Type-2 Hypervisors, Hardware-assisted virtualization, Container cgroups & namespaces`,
      },
      {
        role: 'pyq',
        fileName: 'GATE_CS_OS_PYQ_2021_2023.txt',
        content: `GATE CS 2021 OPERATING SYSTEMS QUESTIONS:
Q1 (2 Marks, Numerical/NAT): Consider a system with 3 processes sharing 4 instances of the same resource type. Each process needs a maximum of 2 units. Is the system deadlock-free? Compute the minimum resource units required to guarantee deadlock freedom. [Unit 2: Deadlocks]
Q2 (2 Marks, MCQ): A computer system uses 4-level paging with a 48-bit virtual address and 4 KB page size. If TLB hit ratio is 90%, TLB access takes 10 ns, and main memory access takes 100 ns, calculate the Effective Memory Access Time (EMAT). [Unit 3: Virtual Memory]
Q3 (1 Mark, MCQ): Which CPU scheduling algorithm suffers from the convoy effect? [Unit 1: CPU Scheduling]

GATE CS 2022 OPERATING SYSTEMS QUESTIONS:
Q1 (2 Marks, MSQ): Consider two concurrent threads sharing a counting semaphore S initialized to 1 with wait() and signal() operations. Which of the following interleavings guarantee mutual exclusion without busy waiting? [Unit 2: Synchronization]
Q2 (2 Marks, Numerical/NAT): Given page reference string 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5 and 3 page frames, compute the difference in page faults between FIFO and LRU (Belady's Anomaly analysis). [Unit 3: Virtual Memory]
Q3 (2 Marks, Numerical/NAT): A UNIX inode has 12 direct pointers, 1 single indirect, 1 double indirect, and 1 triple indirect pointer. Block size is 4 KB and pointer size is 4 bytes. Find the maximum file size supported. [Unit 4: File Systems]

GATE CS 2023 OPERATING SYSTEMS QUESTIONS:
Q1 (2 Marks, Numerical/NAT): Four processes P1..P4 arrive at t=0,1,2,3 with burst times 8,4,9,5. Calculate average waiting time under Shortest Remaining Time First (SRTF). [Unit 1: CPU Scheduling]
Q2 (2 Marks, MCQ): Using Banker's safety algorithm on 5 processes and 3 resource types (A, B, C), determine which safe sequence exists for the given Allocation and Max matrices. [Unit 2: Deadlocks]
Q3 (1 Mark, MCQ): What is the primary cause of thrashing in demand-paged virtual memory systems, and how does the working-set window mitigate it? [Unit 3: Virtual Memory]`,
      },
      {
        role: 'pyq',
        fileName: 'GATE_CS_OS_PYQ_2024_2025.txt',
        content: `GATE CS 2024 OPERATING SYSTEMS QUESTIONS:
Q1 (2 Marks, Numerical/NAT): A multi-level page table system has 32-bit virtual addresses, 8 KB pages, and 4-byte PTEs. If TLB hit rate is 95%, TLB lookup is 5 ns, and RAM access is 80 ns, compute the Effective Memory Access Time. [Unit 3: Virtual Memory]
Q2 (2 Marks, MSQ): Which statements are TRUE regarding kernel-level threads versus user-level threads in POSIX pthreads? [Unit 1: Process Management]
Q3 (2 Marks, Numerical/NAT): A disk queue has requests at cylinders 98, 183, 37, 122, 14, 124, 65, 67 with initial head at 53 moving toward 199. Compute total head movement under SCAN algorithm. [Unit 4: Disk Scheduling]

GATE CS 2025 OPERATING SYSTEMS QUESTIONS:
Q1 (2 Marks, MSQ): Consider a solution to the Producer-Consumer bounded buffer problem using binary semaphores. Under which execution trace can deadlock occur if wait(mutex) and wait(empty) are swapped? [Unit 2: Synchronization]
Q2 (2 Marks, Numerical/NAT): Five processes arrive with burst times and priorities; compute turnaround time using preemptive priority + Round Robin (quantum = 2 ms). [Unit 1: CPU Scheduling]
Q3 (2 Marks, MCQ): In a 64-bit demand paging architecture with inverted page tables, how does hash collision resolution affect memory access latency? [Unit 3: Virtual Memory]`,
      },
    ],
  },
  {
    id: 'uni_dbms',
    label: 'University B.Tech — Database Management Systems (Descriptive)',
    examName: 'University B.Tech End-Semester Examination',
    examCategory: 'University Exam',
    subjectName: 'Database Management Systems',
    upcomingYear: 2027,
    examPattern: 'Descriptive',
    documents: [
      {
        role: 'syllabus',
        fileName: 'BTech_DBMS_Syllabus_2027.txt',
        content: `B.TECH SEMESTER V - DATABASE MANAGEMENT SYSTEMS SYLLABUS
Unit 1: Relational Model & Relational Algebra (Weightage: 18%)
- ER to Relational mapping, Keys, Relational Algebra, Tuple Relational Calculus, SQL Joins & Nested Subqueries
Unit 2: Normalization & Schema Refinement (Weightage: 26%)
- Functional Dependencies, Armstrong's Axioms, Canonical Cover, Lossless Join & Dependency Preservation
- Normal Forms: 1NF, 2NF, 3NF, BCNF, 4NF (Multivalued Dependencies)
Unit 3: Indexing & Query Optimization (Weightage: 20%)
- B-Trees and B+ Trees insertion/deletion, Static & Dynamic Hashing, Cost-based Query Optimization
Unit 4: Transactions, Concurrency Control & Recovery (Weightage: 28%)
- ACID properties, Conflict & View Serializability, Precedence Graph, Two-Phase Locking (Strict 2PL), Timestamp Ordering
- ARIES Recovery Algorithm, Write-Ahead Logging (WAL), Checkpointing
Unit 5: Distributed & NoSQL Databases [NEWLY INTRODUCED] (Weightage: 8%)
- CAP Theorem, BASE properties, Sharding vs Replication`,
      },
      {
        role: 'pyq',
        fileName: 'DBMS_PYQ_2022_2025.txt',
        content: `UNIVERSITY DBMS 2022 PAPER:
Q1 (10 Marks, Long Answer): Define BCNF and 3NF. Given relation R(A,B,C,D,E) with FDs {AB->C, C->D, D->E, E->A}, find all candidate keys and decompose R into BCNF checking lossless join and dependency preservation. [Unit 2]
Q2 (10 Marks, Long Answer): Explain conflict serializability. Draw the precedence graph for schedule S = r1(X); r2(Z); r1(Z); r3(X); r3(Y); w1(X); w3(Y); r2(Y); w2(Z); w2(Y) and determine if S is serializable. [Unit 4]
Q3 (5 Marks, Short Answer): Construct a B+ tree of order 4 for keys 10, 20, 5, 15, 25, 30, 12. [Unit 3]

UNIVERSITY DBMS 2023 PAPER:
Q1 (10 Marks, Long Answer): Explain Strict Two-Phase Locking (Strict 2PL). Why does Strict 2PL prevent cascading aborts while basic 2PL may suffer from them? Illustrate deadlock detection via wait-for graphs. [Unit 4]
Q2 (10 Marks, Long Answer): Compute the minimal (canonical) cover for FD set F = {A->BC, B->C, A->B, AB->C, AC->D} and decompose into 3NF. [Unit 2]
Q3 (5 Marks, Short Answer): Explain shadow paging vs Write-Ahead Logging (WAL). [Unit 4]

UNIVERSITY DBMS 2024 PAPER:
Q1 (10 Marks, Long Answer): Explain the three phases of the ARIES recovery algorithm (Analysis, Redo, Undo) with Log Sequence Numbers (LSN) and Compensation Log Records (CLR). [Unit 4]
Q2 (10 Marks, Long Answer): Convert an ER diagram for a University Course Registration system (weak entities, M:N relationships with attributes) into normalized relational schemas. [Unit 1]
Q3 (5 Marks, Short Answer): Compare B-Tree and B+ Tree indexing for range queries in relational engines. [Unit 3]

UNIVERSITY DBMS 2025 PAPER:
Q1 (10 Marks, Long Answer): Given relation R(A,B,C,D) and FDs {A->B, B->C, C->D}, test whether decomposition R1(A,B), R2(B,C), R3(C,D) is lossless and dependency preserving. Contrast 3NF and BCNF with a counterexample. [Unit 2]
Q2 (10 Marks, Long Answer): Test the given transaction schedule for both Conflict Serializability and View Serializability (blind writes check). [Unit 4]
Q3 (5 Marks, Short Answer): Write SQL queries using correlated subqueries and GROUP BY HAVING clauses for finding top-N salaried employees per department. [Unit 1]`,
      },
    ],
  },
];
