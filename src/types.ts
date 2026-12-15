export type SkillCategory =
  | 'UI/UX Design'
  | 'Web Development'
  | 'Graphic Design'
  | 'Data Analysis'
  | 'Digital Marketing'
  | 'Cybersecurity';

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LessonQuiz {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  type: 'reading' | 'video' | 'exercise';
  summary: string;
  content: string[];
  keyTakeaways: string[];
  videoHighlights?: string[];
  videoUrl?: string;
  videoStoragePath?: string;
  videoFileName?: string;
  lessonNumber?: number;
  quizQuestion?: LessonQuiz;
}

export interface Course {
  id: string;
  title: string;
  category: SkillCategory;
  level: CourseLevel;
  duration: string;
  instructor: {
    name: string;
    role: string;
    bio: string;
  };
  description: string;
  objectives: string[];
  imageUrl?: string;
  imageStoragePath?: string;
  published?: boolean;
  certificationEnabled: boolean;
  certificationRule: string;
  lessons: Lesson[];
  popularity: number;
}

export type OpportunityType =
  | 'Internship'
  | 'Employment'
  | 'Entry-Level Job'
  | 'Fellowship'
  | 'Training Programme'
  | 'Scholarship';

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  location: string;
  type: OpportunityType;
  category: SkillCategory;
  deadline: string;
  compensation?: string;
  eligibility?: string;
  applicationUrl?: string;
  description: string;
  requirements: string[];
  applicationInstructions: string;
  applyContact: string;
}

export interface CommunityReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  isAnnouncement?: boolean;
  category: string;
  title: string;
  body: string;
  createdAt: string;
  likes: string[];
  replies: CommunityReply[];
  reportCount: number;
  reportedByMe?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'course' | 'reminder' | 'opportunity' | 'announcement' | 'certificate';
  createdAt: string;
  read: boolean;
  targetTab?: AppTab;
}

export interface CertificateRecord {
  courseId: string;
  courseTitle: string;
  category: SkillCategory;
  issuedAt: string;
  certificateCode: string;
  certificateUrl?: string;
  verificationStatus?: 'verified' | 'revoked';
}

export interface AiConversation {
  id: string;
  conversationTitle: string;
  createdAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  messageContent: string;
  createdAt: string;
}

export interface NotificationPrefs {
  newCourses: boolean;
  learningReminders: boolean;
  opportunities: boolean;
  communityUpdates: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  lga?: string;
  bio?: string;
  educationLevel?: string;
  avatar?: string;
  role?: 'learner' | 'moderator' | 'admin';
  accountStatus?: 'active' | 'suspended';
  interests: SkillCategory[];
  onboardingCompleted: boolean;
  notificationPrefs: NotificationPrefs;
  enrolledCourseIds: string[];
  completedLessonIds: Record<string, string[]>;
  certificates: CertificateRecord[];
  savedOpportunityIds: string[];
  appliedOpportunityIds: string[];
  createdAt: string;
}

export type AppTab = 'home' | 'explore' | 'learning' | 'opportunities' | 'profile';
