export type QuizCategory =
  | 'All'
  | 'Science'
  | 'Technology'
  | 'History'
  | 'Geography'
  | 'Sports';

export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  category: Exclude<QuizCategory, 'All'>;
  difficulty: QuizDifficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTION_BANK: readonly QuizQuestion[] = [
  // Science
  { id: 'sci-1', category: 'Science', difficulty: 'easy', prompt: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Mercury'], correctIndex: 1, explanation: 'Iron oxide dust on Mars gives the planet its reddish color.' },
  { id: 'sci-2', category: 'Science', difficulty: 'easy', prompt: 'What is the chemical symbol for water?', options: ['H2O', 'CO2', 'NaCl', 'O2'], correctIndex: 0, explanation: 'A water molecule consists of two hydrogen atoms bonded to one oxygen atom.' },
  { id: 'sci-3', category: 'Science', difficulty: 'medium', prompt: 'What powerhouse organelle generates most ATP in eukaryotic cells?', options: ['Ribosome', 'Golgi body', 'Mitochondrion', 'Lysosome'], correctIndex: 2, explanation: 'Mitochondria synthesize ATP via cellular respiration.' },
  { id: 'sci-4', category: 'Science', difficulty: 'medium', prompt: 'What is the approximate speed of light in vacuum?', options: ['30,000 km/s', '150,000 km/s', '300,000 km/s', '1,000,000 km/s'], correctIndex: 2, explanation: 'Light travels at roughly 299,792 km/s in a vacuum.' },
  { id: 'sci-5', category: 'Science', difficulty: 'hard', prompt: 'Which element has the highest electrical conductivity at room temperature?', options: ['Copper', 'Gold', 'Silver', 'Aluminum'], correctIndex: 2, explanation: 'Silver has the highest electrical conductivity of all metals.' },
  { id: 'sci-6', category: 'Science', difficulty: 'hard', prompt: 'What SI unit measures electrical capacitance?', options: ['Henry', 'Farad', 'Weber', 'Tesla'], correctIndex: 1, explanation: 'Capacitance is measured in farads (coulombs per volt).' },

  // Technology
  { id: 'tech-1', category: 'Technology', difficulty: 'easy', prompt: 'What does HTTP stand for?', options: ['HyperText Transfer Protocol', 'High Transmission Text Path', 'Host Terminal Transfer Port', 'Hyperlink Transport Type'], correctIndex: 0, explanation: 'HTTP is the foundational application protocol of the World Wide Web.' },
  { id: 'tech-2', category: 'Technology', difficulty: 'easy', prompt: 'Which data structure operates on Last-In, First-Out (LIFO)?', options: ['Queue', 'Stack', 'Heap', 'Graph'], correctIndex: 1, explanation: 'A stack pushes and pops elements from the same top end.' },
  { id: 'tech-3', category: 'Technology', difficulty: 'medium', prompt: 'What is the worst-case time complexity of binary search on a sorted array?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], correctIndex: 1, explanation: 'Binary search halves the remaining search interval each step.' },
  { id: 'tech-4', category: 'Technology', difficulty: 'medium', prompt: 'Which SQL constraint prevents duplicate values across rows in a column?', options: ['CHECK', 'DEFAULT', 'UNIQUE', 'INDEX'], correctIndex: 2, explanation: 'UNIQUE guarantees no two rows share the same key value.' },
  { id: 'tech-5', category: 'Technology', difficulty: 'hard', prompt: 'Which consensus algorithm is famously used by etcd and CockroachDB?', options: ['Paxos-only', 'Raft', 'Dijkstra', 'Bellman-Ford'], correctIndex: 1, explanation: 'Raft was designed to be an understandable replicated log consensus protocol.' },
  { id: 'tech-6', category: 'Technology', difficulty: 'hard', prompt: 'In TLS 1.3, which legacy key exchange method was completely removed?', options: ['ECDHE', 'DHE', 'Static RSA', 'X25519'], correctIndex: 2, explanation: 'TLS 1.3 mandates forward secrecy and removed static RSA key exchange.' },

  // History
  { id: 'his-1', category: 'History', difficulty: 'easy', prompt: 'In which year did the first Apollo moon landing occur?', options: ['1965', '1969', '1972', '1975'], correctIndex: 1, explanation: 'Apollo 11 landed on the Moon on July 20, 1969.' },
  { id: 'his-2', category: 'History', difficulty: 'easy', prompt: 'Who invented the movable-type printing press in Europe?', options: ['Galileo', 'Johannes Gutenberg', 'Leonardo da Vinci', 'Isaac Newton'], correctIndex: 1, explanation: 'Gutenberg introduced mechanical movable type printing around 1440.' },
  { id: 'his-3', category: 'History', difficulty: 'medium', prompt: 'Which ancient city was buried by Mount Vesuvius in 79 CE?', options: ['Carthage', 'Troy', 'Pompeii', 'Athens'], correctIndex: 2, explanation: 'Pompeii and Herculaneum were preserved under volcanic ash from Vesuvius.' },
  { id: 'his-4', category: 'History', difficulty: 'medium', prompt: 'Which empire built Machu Picchu in the 15th century?', options: ['Aztec', 'Maya', 'Inca', 'Olmec'], correctIndex: 2, explanation: 'Machu Picchu was constructed by the Inca Empire in the Andes.' },
  { id: 'his-5', category: 'History', difficulty: 'hard', prompt: 'The Magna Carta was sealed by King John of England in what year?', options: ['1066', '1215', '1348', '1415'], correctIndex: 1, explanation: 'King John sealed the Magna Carta at Runnymede in June 1215.' },
  { id: 'his-6', category: 'History', difficulty: 'hard', prompt: 'Which scholar authored the 9th-century treatise introducing algebra?', options: ['Al-Khwarizmi', 'Euclid', 'Archimedes', 'Ptolemy'], correctIndex: 0, explanation: 'The word algebra derives from Al-Khwarizmi’s book Al-Jabr.' },

  // Geography
  { id: 'geo-1', category: 'Geography', difficulty: 'easy', prompt: 'Which is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], correctIndex: 3, explanation: 'The Pacific Ocean covers about one-third of Earth’s surface.' },
  { id: 'geo-2', category: 'Geography', difficulty: 'easy', prompt: 'What is the capital city of Japan?', options: ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], correctIndex: 2, explanation: 'Tokyo has been Japan’s capital since 1868.' },
  { id: 'geo-3', category: 'Geography', difficulty: 'medium', prompt: 'Which river flows through the city of Cairo?', options: ['Tigris', 'Nile', 'Danube', 'Amazon'], correctIndex: 1, explanation: 'The Nile flows north through Egypt and Cairo to the Mediterranean.' },
  { id: 'geo-4', category: 'Geography', difficulty: 'medium', prompt: 'Which country has the most natural lakes in the world?', options: ['Brazil', 'Norway', 'Canada', 'Australia'], correctIndex: 2, explanation: 'Canada contains more than half of the world’s natural lakes.' },
  { id: 'geo-5', category: 'Geography', difficulty: 'hard', prompt: 'Which strait separates Europe and Africa at the Mediterranean entrance?', options: ['Bering', 'Hormuz', 'Gibraltar', 'Malacca'], correctIndex: 2, explanation: 'The Strait of Gibraltar separates southern Spain from northern Morocco.' },
  { id: 'geo-6', category: 'Geography', difficulty: 'hard', prompt: 'Mount Kilimanjaro is located in which country?', options: ['Kenya', 'Tanzania', 'Ethiopia', 'Uganda'], correctIndex: 1, explanation: 'Kilimanjaro, Africa’s highest peak, stands in northeastern Tanzania.' },

  // Sports
  { id: 'spo-1', category: 'Sports', difficulty: 'easy', prompt: 'How many players from one team are on a standard football (soccer) field?', options: ['9', '10', '11', '12'], correctIndex: 2, explanation: 'Each side fields 11 players including the goalkeeper.' },
  { id: 'spo-2', category: 'Sports', difficulty: 'easy', prompt: 'In standard chess, which piece can jump over other pieces?', options: ['Bishop', 'Rook', 'Knight', 'Queen'], correctIndex: 2, explanation: 'Knights move in an L-shape and leap over intervening pieces.' },
  { id: 'spo-3', category: 'Sports', difficulty: 'medium', prompt: 'How many balls are racked in standard 8-ball pool (excluding the cue ball)?', options: ['12', '15', '16', '21'], correctIndex: 1, explanation: 'Seven solids, seven stripes, and the 8-ball form the 15-ball rack.' },
  { id: 'spo-4', category: 'Sports', difficulty: 'medium', prompt: 'How many points is a touchdown worth in American football before the extra kick?', options: ['3', '5', '6', '7'], correctIndex: 2, explanation: 'A touchdown scores 6 points before a PAT or two-point conversion.' },
  { id: 'spo-5', category: 'Sports', difficulty: 'hard', prompt: 'What is the maximum possible score on a single turn with three darts in standard darts?', options: ['150', '160', '170', '180'], correctIndex: 3, explanation: 'Three treble 20s give 60 × 3 = 180 points.' },
  { id: 'spo-6', category: 'Sports', difficulty: 'hard', prompt: 'In carrom, how many points is the red Queen typically worth after being covered?', options: ['1', '2', '3', '5'], correctIndex: 2, explanation: 'International carrom rules award 3 bonus points for covering the Queen.' },
];

export interface QuizAnswerRecord {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  correct: boolean;
  pointsEarned: number;
}

export interface QuizSessionState {
  category: QuizCategory;
  questions: QuizQuestion[];
  currentIndex: number;
  score: number;
  streak: number;
  answers: QuizAnswerRecord[];
  revealed: boolean;
  finished: boolean;
}

export function createQuizSession(
  category: QuizCategory = 'All',
  count = 10,
  rng: () => number = Math.random,
): QuizSessionState {
  const pool =
    category === 'All'
      ? [...QUIZ_QUESTION_BANK]
      : QUIZ_QUESTION_BANK.filter((q) => q.category === category);

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return {
    category,
    questions: pool.slice(0, Math.min(count, pool.length)),
    currentIndex: 0,
    score: 0,
    streak: 0,
    answers: [],
    revealed: false,
    finished: false,
  };
}

export function answerQuizQuestion(
  state: QuizSessionState,
  selectedIndex: number | null,
  secondsLeft: number,
): QuizSessionState {
  if (state.revealed || state.finished) return state;
  const question = state.questions[state.currentIndex];
  const isCorrect = selectedIndex === question.correctIndex;
  const speedBonus = isCorrect ? Math.max(0, Math.round(secondsLeft * 5)) : 0;
  const streakBonus = isCorrect ? state.streak * 20 : 0;
  const pointsEarned = isCorrect ? 100 + speedBonus + streakBonus : 0;

  return {
    ...state,
    score: state.score + pointsEarned,
    streak: isCorrect ? state.streak + 1 : 0,
    revealed: true,
    answers: [
      ...state.answers,
      {
        questionId: question.id,
        selectedIndex,
        correctIndex: question.correctIndex,
        correct: isCorrect,
        pointsEarned,
      },
    ],
  };
}

export function advanceQuizQuestion(state: QuizSessionState): QuizSessionState {
  if (!state.revealed || state.finished) return state;
  if (state.currentIndex + 1 >= state.questions.length) {
    return { ...state, finished: true };
  }
  return {
    ...state,
    currentIndex: state.currentIndex + 1,
    revealed: false,
  };
}
