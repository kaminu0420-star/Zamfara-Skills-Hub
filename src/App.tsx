import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Compass,
  Home,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { COURSES, OPPORTUNITIES } from './data/catalog.ts';
import { adminApi } from './lib/adminApi.ts';
import { api } from './lib/api.ts';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import type {
  AppTab,
  CertificateRecord,
  Course,
  NotificationItem,
  Opportunity,
  SkillCategory,
  UserProfile,
} from './types.ts';
import { AuthScreen, ProfileSetupStep } from './components/AuthScreen.tsx';
import { AvatarBadge, HubLogo } from './components/BrandMark.tsx';
import { CommunityView } from './components/CommunityView.tsx';
import { CourseDetailModal } from './components/CourseDetailModal.tsx';
import { ExploreCoursesView } from './components/ExploreCoursesView.tsx';
import { HomeDashboardView } from './components/HomeDashboardView.tsx';
import { LearningModuleView } from './components/LearningModuleView.tsx';
import { MyLearningView } from './components/MyLearningView.tsx';
import { NotificationsSheet } from './components/NotificationsSheet.tsx';
import { OpportunitiesView } from './components/OpportunitiesView.tsx';
import { ProfileAndSettingsView } from './components/ProfileAndSettingsView.tsx';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { PublicWebsiteView } from './components/PublicWebsiteView.tsx';
import { DesignStudioView } from './components/DesignStudioView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { OnboardingScreen, SplashScreen } from './components/SplashAndOnboarding.tsx';

type AppStage = 'website' | 'studio' | 'splash' | 'onboarding' | 'auth' | 'app' | 'admin';

function AppContent() {
  const {
    user,
    token,
    loading: authLoading,
    passwordRecoveryMode,
    setAuthSession,
    setUser,
    signOut,
    clearPasswordRecovery,
  } = useAuth();

  const [stage, setStage] = useState<AppStage>('website');
  const [authInitialMode, setAuthInitialMode] = useState<'landing' | 'login' | 'register' | 'forgot'>('login');

  const [courses, setCourses] = useState<Course[]>(COURSES);
  const [opportunities, setOpportunities] = useState<Opportunity[]>(OPPORTUNITIES);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [showCommunity, setShowCommunity] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [exploreCategory, setExploreCategory] = useState<SkillCategory | 'All'>('All');
  const [detailCourse, setDetailCourse] = useState<Course | null>(null);
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (detailCourse) setDetailCourse(null);
        if (showNotifications) setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailCourse, showNotifications]);

  useEffect(() => {
    api
      .getCatalog()
      .then((res) => {
        if (res.courses?.length) setCourses(res.courses);
        if (res.opportunities?.length) setOpportunities(res.opportunities);
      })
      .catch(() => {
        // Fallback to bundled catalog if request fails
      });
  }, []);

  const refreshCourses = useCallback(() => {
    adminApi
      .fetchMergedCatalog()
      .then((merged) => {
        if (merged?.length) setCourses(merged);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    api
      .getNotifications(token)
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
    refreshCourses();
  }, [token, refreshCourses]);

  // Automatically enter the learner portal when an authenticated session is restored
  useEffect(() => {
    if (user && token && !passwordRecoveryMode && (stage === 'website' || stage === 'auth')) {
      setStage('app');
    }
  }, [user, token, passwordRecoveryMode, stage]);

  const handleDemoLogin = useCallback(async () => {
    try {
      const res = await api.loginDemo();
      setAuthSession(res.token, res.user);
      setActiveTab('home');
      setShowCommunity(false);
      setActiveCourse(null);
      setStage('app');
    } catch {
      setAuthInitialMode('login');
      setStage('auth');
    }
  }, [setAuthSession]);

  const handleAuthenticated = (newToken: string, loggedUser: UserProfile) => {
    setAuthSession(newToken, loggedUser);
    setActiveTab('home');
    setShowCommunity(false);
    setActiveCourse(null);
    setStage('app');
  };

  const handleLogout = async () => {
    await signOut();
    setNotifications([]);
    setActiveCourse(null);
    setDetailCourse(null);
    setShowCommunity(false);
    setShowNotifications(false);
    setStage('website');
  };

  const handleEnroll = async (courseId: string) => {
    if (!token) return;
    const res = await api.enrollCourse(token, courseId);
    setUser(res.user);
  };

  const handleToggleLesson = async (
    courseId: string,
    lessonId: string,
    completed: boolean
  ): Promise<CertificateRecord | null> => {
    if (!token) return null;
    const res = await api.completeLesson(token, courseId, lessonId, completed);
    setUser(res.user);
    if (res.newlyIssuedCertificate) {
      api
        .getNotifications(token)
        .then((n) => setNotifications(n.notifications))
        .catch(() => {});
    }
    return res.newlyIssuedCertificate ?? null;
  };

  const handleToggleSaveOpportunity = async (oppId: string) => {
    if (!token) return;
    const res = await api.toggleSaveOpportunity(token, oppId);
    setUser(res.user);
  };

  const handleApplyOpportunity = async (oppId: string) => {
    if (!token) return;
    const res = await api.applyOpportunity(token, oppId);
    setUser(res.user);
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (!token) return;
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    await api.markNotificationRead(token, id).catch(() => {});
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await api.markNotificationRead(token).catch(() => {});
  };

  if (passwordRecoveryMode) {
    return (
      <AuthScreen
        passwordRecoveryMode
        onPasswordRecovered={() => {
          clearPasswordRecovery();
          setStage('app');
        }}
        onBackToWebsite={() => {
          clearPasswordRecovery();
          setStage('website');
        }}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (stage === 'website' && !authLoading) {
    return (
      <PublicWebsiteView
        courses={courses}
        opportunities={opportunities}
        onLogin={() => {
          setAuthInitialMode('login');
          setStage('auth');
        }}
        onGetStarted={() => {
          setAuthInitialMode('register');
          setStage('auth');
        }}
        onDemoLogin={handleDemoLogin}
        onOpenWalkthrough={() => setStage('splash')}
        onOpenDesignStudio={() => setStage('studio')}
      />
    );
  }

  if (stage === 'studio') {
    return (
      <DesignStudioView
        onBackToWebsite={() => setStage('website')}
        onLaunchTarget={(target) => {
          if (target === 'splash') {
            setStage('splash');
          } else if (target === 'onboarding') {
            setStage('onboarding');
          } else if (target === 'demo') {
            handleDemoLogin();
          } else {
            setAuthInitialMode(target);
            setStage('auth');
          }
        }}
      />
    );
  }

  if (stage === 'splash') {
    return (
      <SplashScreen
        onComplete={() => setStage('onboarding')}
        onBack={() => setStage('website')}
      />
    );
  }

  if (stage === 'onboarding') {
    return (
      <OnboardingScreen
        onFinish={() => {
          setAuthInitialMode('register');
          setStage('auth');
        }}
        onBack={() => setStage('website')}
      />
    );
  }

  const authFallback = (
    <AuthScreen
      initialMode={authInitialMode}
      onBackToWebsite={() => setStage('website')}
      onAuthenticated={handleAuthenticated}
    />
  );

  if (stage === 'auth') {
    return authFallback;
  }

  return (
    <ProtectedRoute fallback={authFallback}>
      {({ user: activeUser, token: activeToken }) => {
        if (!activeUser.onboardingCompleted && stage !== 'admin') {
          return (
            <ProfileSetupStep
              user={activeUser}
              token={activeToken}
              onCompleted={(updated) => setUser(updated)}
            />
          );
        }

        if (stage === 'admin' && activeUser.role === 'admin') {
          return (
            <AdminDashboardView
              adminUser={activeUser}
              onBackToPortal={() => setStage('app')}
              onLogout={handleLogout}
              onCatalogChanged={refreshCourses}
            />
          );
        }

        const unreadCount = notifications.filter((n) => !n.read).length;

        const navItems: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
          { id: 'home', label: 'Home', icon: Home },
          { id: 'explore', label: 'Explore', icon: Compass },
          { id: 'learning', label: 'My Learning', icon: BookOpen },
          { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
          { id: 'profile', label: 'Profile', icon: User },
        ];

        const navigateTab = (tab: AppTab) => {
          setActiveTab(tab);
          setShowCommunity(false);
          setActiveCourse(null);
        };

        return (
          <div className="min-h-screen bg-slate-50 text-slate-900">
            {/* Compact Sticky Top App Bar */}
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
              <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 xs:px-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => navigateTab('home')}
                  className="flex min-w-0 items-center gap-2 text-left whitespace-nowrap shrink-0"
                >
                  <HubLogo size={30} />
                  <span className="font-display text-sm font-bold tracking-tight text-[#05573C] xs:text-base">
                    Zamfara Skills Hub
                  </span>
                </button>

                <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 shrink-0">
                  {activeUser.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => setStage('admin')}
                      aria-label="Open Admin Dashboard"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#05573C] px-2.5 text-xs font-semibold text-white hover:bg-[#044530] transition-colors whitespace-nowrap shrink-0 sm:px-3"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span className="hidden sm:inline">Admin</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowCommunity(true);
                      setActiveCourse(null);
                    }}
                    aria-label="Open Tech Community"
                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:px-3 ${
                      showCommunity
                        ? 'bg-[#EFF7F2] text-[#05573C]'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span className="hidden sm:inline">Community</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowNotifications(true)}
                    aria-label={`Open notifications (${unreadCount} unread)`}
                    className="relative flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#05573C] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTab('profile')}
                    aria-label="Open profile"
                    className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100"
                  >
                    <AvatarBadge name={activeUser.fullName} avatar={activeUser.avatar} size="sm" />
                  </button>
                </div>
              </div>
            </header>

            {/* Tablet Rail (md) + Persistent Desktop Sidebar (lg / 2xl) + Fluid Content Area */}
            <div className="mx-auto flex max-w-[1440px]">
              <aside
                aria-label="Sidebar navigation"
                className="hidden shrink-0 border-r border-slate-200 bg-white/80 py-5 md:flex md:w-20 md:flex-col md:justify-between md:px-2 lg:w-64 lg:px-3 2xl:w-72 min-h-[calc(100vh-3.5rem)]"
              >
                <nav aria-label="Main navigation" className="space-y-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = !showCommunity && !activeCourse && activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTab(item.id)}
                        className={`flex min-h-[48px] w-full items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition-colors md:flex-col lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-sm ${
                          isActive
                            ? 'bg-[#05573C] text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}

                  <div className="my-3 border-t border-slate-200" />

                  <button
                    type="button"
                    onClick={() => {
                      setShowCommunity(true);
                      setActiveCourse(null);
                    }}
                    className={`flex min-h-[48px] w-full items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition-colors md:flex-col lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-sm ${
                      showCommunity
                        ? 'bg-[#05573C] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Users className="h-4 w-4 shrink-0" />
                    <span className="truncate lg:hidden">Community</span>
                    <span className="hidden lg:inline">Tech Community</span>
                  </button>

                  {activeUser.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => setStage('admin')}
                      className="flex min-h-[48px] w-full items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold text-[#05573C] bg-[#EFF7F2] hover:bg-emerald-100 transition-colors md:flex-col lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-sm"
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span className="truncate lg:hidden">Admin</span>
                      <span className="hidden lg:inline">Admin Dashboard</span>
                    </button>
                  )}
                </nav>

                {/* Desktop Sidebar Learner Context */}
                <div className="hidden rounded-2xl border border-slate-200 bg-slate-50 p-3.5 lg:block">
                  <div className="flex items-center gap-2.5">
                    <AvatarBadge name={activeUser.fullName} avatar={activeUser.avatar} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{activeUser.fullName}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {activeUser.lga || 'Gusau'}, Zamfara
                      </p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] text-slate-600 tabular-nums">
                    {activeUser.enrolledCourseIds.length} enrolled · {activeUser.certificates.length} certificate
                    {activeUser.certificates.length === 1 ? '' : 's'}
                  </p>
                </div>
              </aside>

              <main className="min-w-0 flex-1 px-3 py-5 pb-24 xs:px-4 sm:px-6 md:pb-10 lg:px-8">
                {activeCourse ? (
                  <LearningModuleView
                    course={activeCourse}
                    user={activeUser}
                    onBack={() => {
                      setActiveCourse(null);
                      setActiveTab('learning');
                    }}
                    onToggleLesson={handleToggleLesson}
                  />
                ) : showCommunity ? (
                  <CommunityView
                    token={activeToken}
                    user={activeUser}
                    onBack={() => setShowCommunity(false)}
                  />
                ) : activeTab === 'home' ? (
                  <HomeDashboardView
                    user={activeUser}
                    courses={courses}
                    opportunities={opportunities}
                    onNavigateTab={navigateTab}
                    onOpenCommunity={() => setShowCommunity(true)}
                    onSelectCourse={(c) => setDetailCourse(c)}
                    onStartLearning={(c) => setActiveCourse(c)}
                    onSelectCategory={(cat) => {
                      setExploreCategory(cat);
                      navigateTab('explore');
                    }}
                    onSelectOpportunity={(opp) => {
                      setSelectedOpportunity(opp);
                      navigateTab('opportunities');
                    }}
                  />
                ) : activeTab === 'explore' ? (
                  <ExploreCoursesView
                    courses={courses}
                    user={activeUser}
                    selectedCategory={exploreCategory}
                    onSelectCategory={setExploreCategory}
                    onSelectCourse={(c) => setDetailCourse(c)}
                    onStartLearning={(c) => setActiveCourse(c)}
                  />
                ) : activeTab === 'learning' ? (
                  <MyLearningView
                    user={activeUser}
                    courses={courses}
                    onStartLearning={(c) => setActiveCourse(c)}
                    onExploreCourses={() => navigateTab('explore')}
                  />
                ) : activeTab === 'opportunities' ? (
                  <OpportunitiesView
                    opportunities={opportunities}
                    user={activeUser}
                    selectedOpportunity={selectedOpportunity}
                    onSelectOpportunity={setSelectedOpportunity}
                    onToggleSave={handleToggleSaveOpportunity}
                    onApply={handleApplyOpportunity}
                  />
                ) : (
                  <ProfileAndSettingsView
                    user={activeUser}
                    token={activeToken}
                    courses={courses}
                    onUserUpdated={setUser}
                    onLogout={handleLogout}
                  />
                )}
              </main>
            </div>

            {/* Fixed 5-Tab Bottom Navigation Bar on Mobile */}
            <nav
              aria-label="Bottom navigation"
              className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
            >
              <div className="grid h-16 grid-cols-5 items-center">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = !showCommunity && !activeCourse && activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                        isActive ? 'text-[#05573C]' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Course Details Modal */}
            {detailCourse && (
              <CourseDetailModal
                course={detailCourse}
                user={activeUser}
                onClose={() => setDetailCourse(null)}
                onEnroll={handleEnroll}
                onStartLearning={(c) => {
                  setDetailCourse(null);
                  setActiveCourse(c);
                }}
              />
            )}

            {/* Notifications Drawer */}
            {showNotifications && (
              <NotificationsSheet
                notifications={notifications}
                onClose={() => setShowNotifications(false)}
                onMarkRead={handleMarkNotificationRead}
                onMarkAllRead={handleMarkAllRead}
                onNavigateTab={navigateTab}
              />
            )}
          </div>
        );
      }}
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
