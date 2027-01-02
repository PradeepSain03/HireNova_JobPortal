import { createBrowserRouter, Outlet, RouterProvider, useLocation } from 'react-router-dom'
import Login from './components/auth/Login'
import Signup from './components/auth/Signup'
import Home from './components/pages/Home'
import Jobs from './components/pages/Jobs'
import Browse from './components/pages/Browse'
import SavedJobs from './components/pages/SavedJobs'
import MyApplications from './components/pages/MyApplications'
import Profile from './components/user/Profile'
import JobDescription from './components/shared/JobDescription'
import Companies from './components/admin/Companies'
import CompanyCreate from './components/admin/CompanyCreate'
import CompanySetup from './components/admin/CompanySetup'
import AdminJobs from "./components/admin/AdminJobs";
import PostJob from './components/admin/PostJob'
import Applicants from './components/admin/Applicants'
import ProtectedRoute from './components/admin/ProtectedRoute'
import ProfileCompletionFloatingButton from './components/shared/ProfileCompletionFloatingButton'
import SavedJobsSync from './components/shared/SavedJobsSync'
import EmployerHome from './components/employer/EmployerHome'
import EmployerLogin from './components/employer/EmployerLogin'
import EmployerSignup from './components/employer/EmployerSignup'
import EmployerDashboard from './components/employer/EmployerDashboard'
import EmployerCompanies from './components/employer/EmployerCompanies'
import EmployerPostJob from './components/employer/EmployerPostJob'
import EmployerContact from './components/employer/EmployerContact'
import EmployerJobs from './components/employer/EmployerJobs'
import EmployerJobDescription from './components/employer/EmployerJobDescription'
import EmployerApplicants from './components/employer/EmployerApplicants'
import EmployerInterviews from './components/employer/EmployerInterviews'
import EmployerTalentBookmarks from './components/employer/EmployerTalentBookmarks'
import EmployerProtectedRoute from './components/employer/EmployerProtectedRoute'
import EmployerProfile from './components/employer/EmployerProfile'
import { EmployerWorkspaceProvider } from './components/employer/EmployerWorkspaceProvider'
import EmployerWorkspaceLayout from './components/employer/EmployerWorkspaceLayout'


function AppLayout() {
  const location = useLocation();
  const isEmployerRoute = location.pathname === '/employer' || location.pathname.startsWith('/employer/');

  return (
    <EmployerWorkspaceProvider>
      <SavedJobsSync />
      <Outlet />
      {!isEmployerRoute && <ProfileCompletionFloatingButton />}
    </EmployerWorkspaceProvider>
  )
}


const appRouter = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: '/',
        element: <Home />
      },
      {
        path: '/login',
        element: <Login />
      },
      {
        path: '/signup',
        element: <Signup />
      },
      {
        path: "/jobs",
        element: <Jobs />
      },
      {
        path: "/description/:id",
        element: <JobDescription />
      },
      {
        path: "/browse",
        element: <Browse />
      },
      {
        path: "/saved-jobs",
        element: <SavedJobs />
      },
      {
        path: "/employer",
        element: <EmployerHome />
      },
      {
        path: "/employer/login",
        element: <EmployerLogin />
      },
      {
        path: "/employer/signup",
        element: <EmployerSignup />
      },
      {
        path: "/employer/profile",
        element: (
          <EmployerProtectedRoute skipOnboarding>
            <EmployerWorkspaceLayout><EmployerProfile /></EmployerWorkspaceLayout>
          </EmployerProtectedRoute>
        )
      },
      {
        path: "/employer/dashboard",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerDashboard /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/companies",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerCompanies /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/post-job",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerPostJob /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/contact",
        element: <EmployerWorkspaceLayout><EmployerContact /></EmployerWorkspaceLayout>
      },
      {
        path: "/employer/jobs",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerJobs /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/jobs/:id/description",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerJobDescription /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/jobs/:id/applicants",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerApplicants /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/interviews",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerInterviews /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/employer/talent-bookmarks",
        element: <EmployerProtectedRoute><EmployerWorkspaceLayout><EmployerTalentBookmarks /></EmployerWorkspaceLayout></EmployerProtectedRoute>
      },
      {
        path: "/my-applications",
        element: <MyApplications />
      },
      {
        path: "/profile",
        element: <Profile />
      },
      // admin ke liye yha se start hoga
      {
        path:"/admin/companies",
        element: <ProtectedRoute><Companies/></ProtectedRoute>
      },
      {
        path:"/admin/companies/create",
        element: <ProtectedRoute><CompanyCreate/></ProtectedRoute>
      },
      {
        path:"/admin/companies/:id",
        element:<ProtectedRoute><CompanySetup/></ProtectedRoute>
      },
      {
        path:"/admin/jobs",
        element:<ProtectedRoute><AdminJobs/></ProtectedRoute>
      },
      {
        path:"/admin/jobs/create",
        element:<ProtectedRoute><PostJob/></ProtectedRoute>
      },
      {
        path:"/admin/jobs/:id/applicants",
        element:<ProtectedRoute><Applicants/></ProtectedRoute>
      },
    ],
  },
])
function App() {

  return (
    <div>
      <RouterProvider router={appRouter} />
    </div>
  )
}

export default App
