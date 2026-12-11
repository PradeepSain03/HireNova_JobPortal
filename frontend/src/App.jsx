import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom'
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


function AppLayout() {
  return (
    <>
      <SavedJobsSync />
      <Outlet />
      <ProfileCompletionFloatingButton />
    </>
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
