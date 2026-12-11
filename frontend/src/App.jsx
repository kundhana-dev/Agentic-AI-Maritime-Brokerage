import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://127.0.0.1:8000/api/routes/analyze'
const QUOTATION_GENERATE_API_URL = 'http://127.0.0.1:8000/api/quotations/generate'
const PORTS_API_URL = 'http://127.0.0.1:8000/api/routes/ports'
const SUMMARY_API_URL = 'http://127.0.0.1:8000/api/routes/summary'
const REGISTER_API_URL = 'http://127.0.0.1:8000/api/auth/register'
const LOGIN_API_URL = 'http://127.0.0.1:8000/api/auth/login'
const QUOTATIONS_API_URL = 'http://127.0.0.1:8000/api/quotations'
const ADMIN_USERS_API_URL = 'http://127.0.0.1:8000/api/admin/users'
const ADMIN_QUOTATIONS_API_URL = 'http://127.0.0.1:8000/api/admin/quotations'
const ADMIN_SUMMARY_API_URL = 'http://127.0.0.1:8000/api/admin/quotations/summary'

const ADMIN = {
  id: 0,
  name: 'MaritimeIQ Admin',
  email: 'admin@maritimeiq.com',
  role: 'admin'
}

const ROUTE_OPTIONS = [
  {
    id: 'cheapest',
    title: 'Cheapest',
    description: 'Choose the route with the lowest freight cost.',
    badge: 'Lowest Cost'
  },
  {
    id: 'fastest',
    title: 'Fastest',
    description: 'Choose the route with the shortest transit time.',
    badge: 'Shortest Time'
  },
  {
    id: 'balanced',
    title: 'Balanced',
    description: 'Balance transit time, distance and transshipments.',
    badge: 'Recommended'
  }
]

// Safely convert stored route results into JavaScript objects.
const parseRouteResult = (routeResult) => {
  if (!routeResult) return null

  if (typeof routeResult === 'object') {
    return routeResult
  }

  if (typeof routeResult === 'string') {
    try {
      return JSON.parse(routeResult)
    } catch (error) {
      console.error('Unable to parse route result:', error)
      return null
    }
  }

  return null
}


function AnalyticsDashboard({ quotations, users }) {
  const approved = quotations.filter(
    q => (q.status || '').toLowerCase() === 'approved'
  )

  const pending = quotations.filter(
    q => (q.status || '').toLowerCase() === 'pending'
  )

  const rejected = quotations.filter(
    q => (q.status || '').toLowerCase() === 'rejected'
  )

  const getQuotation = q =>
    q.route_result?.quotation ||
    q.route_result?.quotation_result ||
    {}

 const getAmount = q => {
  const quotation = getQuotation(q)
  return Number(quotation.total_quotation_usd ?? 0)
}

  const getProfit = q => {
    const quotation = getQuotation(q)
    return Number(quotation.total_profit_usd ?? 0)
  }

  const getMargin = q => {
    const quotation = getQuotation(q)
    return Number(quotation.actual_margin_percent ?? 0)
  }

  const approvedValue = approved.reduce(
    (sum, q) => sum + getAmount(q), 0
  )

  const estimatedProfit = approved.reduce(
    (sum, q) => sum + getProfit(q), 0
  )

  
const quotationsWithMargin = approved.filter(q => {
  const quotation = getQuotation(q)
  return quotation.actual_margin_percent !== null &&
    quotation.actual_margin_percent !== undefined &&
    quotation.actual_margin_percent !== ''
})

const averageMargin = quotationsWithMargin.length
  ? quotationsWithMargin.reduce(
      (sum, q) => sum + getMargin(q), 0
    ) / quotationsWithMargin.length
  : 0


  const formatMoney = value =>
    '$' + value.toLocaleString('en-US', {
      maximumFractionDigits: 2
    })

  const statusData = [
    { label: 'Approved', value: approved.length, color: '#168b83' },
    { label: 'Pending', value: pending.length, color: '#d69e36' },
    { label: 'Rejected', value: rejected.length, color: '#d45b5b' }
  ]

  const cargoData = [
    'Electronics',
    'Textiles',
    'Machinery',
    'Food Products',
    'General Cargo'
  ].map(name => ({
    name,
    value: quotations.filter(
      q => (q.cargo_type || '').toLowerCase() === name.toLowerCase()
    ).length
  }))

  const routeCounts = {}

  quotations.forEach(q => {
    const route = `${q.origin || 'Unknown'} → ${q.destination || 'Unknown'}`
    routeCounts[route] = (routeCounts[route] || 0) + 1
  })

  const topRoutes = Object.entries(routeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const monthlyData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setMonth(date.getMonth() - (5 - index))

    const month = date.getMonth()
    const year = date.getFullYear()

    const monthQuotes = approved.filter(q => {
      if (!q.created_at) return false
      const qDate = new Date(q.created_at)
      return qDate.getMonth() === month &&
        qDate.getFullYear() === year
    })

    return {
      label: date.toLocaleString('en-US', {
  month: 'short',
  year: '2-digit'
}),
      value: monthQuotes.reduce((sum, q) => sum + getAmount(q), 0)
    }
  })

  const maxMonthly = Math.max(
    ...monthlyData.map(m => m.value),
    1
  )

  const Panel = ({ title, children }) => (
    <div className="data-panel">
      <h2>{title}</h2>
      {children}
    </div>
  )

  const Bar = ({ label, value, max, color = '#168b83' }) => (
    <div style={{ marginBottom: '16px' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '10px',
        marginBottom: '7px',
        fontSize: '13px'
      }}>
        <strong>{label}</strong>
        <span>{value}</span>
      </div>

      <div style={{
        height: '10px',
        background: '#e5e7eb',
        borderRadius: '20px',
        overflow: 'hidden'
      }}>
        <div style={{
          height: '100%',
          width: `${max ? Math.max(0, Math.min(100, value / max * 100)) : 0}%`,
          background: color,
          borderRadius: '20px',
          transition: 'width 0.3s'
        }} />
      </div>
    </div>
  )

  return (
    <>
      <div className="data-panel">
        <span className="section-label">BUSINESS PERFORMANCE</span>
        <h2>MaritimeIQ Analytics</h2>
        <p className="muted">
          An overview of quotation activity and estimated financial performance.
        </p>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span>TOTAL QUOTATIONS</span>
          <h2>{quotations.length}</h2>
          <p>All customer requests</p>
        </div>

        <div className="stat-card">
          <span>APPROVED QUOTATIONS</span>
          <h2>{approved.length}</h2>
          <p>Approved requests</p>
        </div>

        <div className="stat-card">
          <span>ESTIMATED QUOTATION VALUE</span>
          <h2>{formatMoney(approvedValue)}</h2>
          <p>Approved quotation value, not collected revenue</p>
        </div>

        <div className="stat-card">
          <span>ESTIMATED PROFIT</span>
          <h2>{formatMoney(estimatedProfit)}</h2>
          <p>Based on stored quotation estimates</p>
        </div>

        <div className="stat-card">
          <span>AVERAGE PROFIT MARGIN</span>
          <h2>{averageMargin.toFixed(2)}%</h2>
          <p>Approved quotations with margin data</p>
        </div>

        <div className="stat-card">
          <span>REGISTERED CUSTOMERS</span>
          <h2>{users.length}</h2>
          <p>Customer accounts</p>
        </div>
      </div>

      <Panel title="Monthly Estimated Quotation Value">
        <p className="muted">
          Approved quotations from the last six calendar months.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: '12px',
          alignItems: 'end',
          minHeight: '190px',
          paddingTop: '15px'
        }}>
          {monthlyData.map(item => (
            <div key={item.label} style={{
              textAlign: 'center',
              minWidth: 0
            }}>
              <strong style={{
                fontSize: '10px',
                display: 'block',
                overflowWrap: 'anywhere'
              }}>
                {formatMoney(item.value)}
              </strong>

              <div style={{
                height: '115px',
                display: 'flex',
                alignItems: 'end',
                justifyContent: 'center',
                margin: '8px 0'
              }}>
                <div style={{
                  width: '65%',
                  height: `${Math.max(4, item.value / maxMonthly * 100)}%`,
                  background: '#168b83',
                  borderRadius: '7px 7px 0 0'
                }} />
              </div>

              <strong style={{ fontSize: '12px' }}>
                {item.label}
              </strong>
            </div>
          ))}
        </div>
      </Panel>

      <div className="data-panel">
        <h2>Quotation Status Analysis</h2>
        <p className="muted">
          Distribution of customer quotation requests.
        </p>

        {statusData.map(item => (
          <Bar
            key={item.label}
            label={item.label}
            value={item.value}
            max={Math.max(quotations.length, 1)}
            color={item.color}
          />
        ))}
      </div>

      <div className="data-panel">
        <h2>Cargo Category Analysis</h2>
        <p className="muted">
          Number of quotations by cargo type.
        </p>

        {cargoData.map(item => (
          <Bar
            key={item.name}
            label={item.name}
            value={item.value}
            max={Math.max(quotations.length, 1)}
          />
        ))}
      </div>

      <div className="data-panel">
        <h2>Top Performing Shipping Routes</h2>
        <p className="muted">
          Routes ranked by quotation request frequency, not profitability.
        </p>

        {topRoutes.length === 0 ? (
          <p>No route data available yet.</p>
        ) : (
          topRoutes.map(([route, count], index) => (
            <div className="data-row" key={route}>
              <strong>#{index + 1} {route}</strong>
              <span>{count} quotations</span>
            </div>
          ))
        )}
      </div>

      <div className="data-panel">
        <h2>Financial Performance</h2>

        <div className="data-row">
          <strong>Approved quotation value</strong>
          <strong>{formatMoney(approvedValue)}</strong>
        </div>

        <div className="data-row">
          <strong>Estimated profit</strong>
          <strong>{formatMoney(estimatedProfit)}</strong>
        </div>

        <div className="data-row">
          <strong>Average estimated margin</strong>
          <strong>{averageMargin.toFixed(2)}%</strong>
        </div>

        <p className="muted">
          These are estimates derived from approved quotation records.
          Actual collected revenue, expenses and completed shipments are
          not tracked in the current database.
        </p>
      </div>

      <div className="data-panel">
        <h2>Business Insights</h2>

        <div className="data-row">
          <span>Total customer requests</span>
          <strong>{quotations.length}</strong>
        </div>

        <div className="data-row">
          <span>Approval rate</span>
          <strong>
            {quotations.length
              ? (approved.length / quotations.length * 100).toFixed(1)
              : '0.0'}%
          </strong>
        </div>

        <div className="data-row">
          <span>Pending requests</span>
          <strong>{pending.length}</strong>
        </div>

        <div className="data-row">
          <span>Rejected requests</span>
          <strong>{rejected.length}</strong>
        </div>
      </div>
    </>
  )
}


function App() {
  const [page, setPage] = useState('home')

  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState('')

  const [quotations, setQuotations] = useState([])
  const [adminQuotations, setAdminQuotations] = useState([])
  const [adminQuotesLoading, setAdminQuotesLoading] = useState(false)
  const [adminQuotesError, setAdminQuotesError] = useState('')

  const [quotationSummary, setQuotationSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  })

  const [routeAnalyses, setRouteAnalyses] = useState(() =>
    Number(localStorage.getItem('miq_route_analyses') || '0')
  )

  const [currentUser, setCurrentUser] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [selectedOption, setSelectedOption] = useState('balanced')
  const [reviewingQuotation, setReviewingQuotation] = useState(null)

  const [ports, setPorts] = useState({
    origins: [],
    destinations: []
  })

  const [portsLoading, setPortsLoading] = useState(true)
  const [portsError, setPortsError] = useState('')

  const [routeSummary, setRouteSummary] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [summaryError, setSummaryError] = useState('')

  const [login, setLogin] = useState({
    email: '',
    password: ''
  })

  const [register, setRegister] = useState({
    name: '',
    country: '',
    phone: '',
    email: '',
    password: ''
  })

  const [shipment, setShipment] = useState({
    origin: 'Chennai',
    destination: 'Dubai',
    cargo_type: 'Electronics',
    containers: 2
  })

  // Fetch available ports
  useEffect(() => {
    const fetchPorts = async () => {
      try {
        setPortsLoading(true)
        setPortsError('')

        const response = await fetch(PORTS_API_URL)

        if (!response.ok) {
          throw new Error('Could not fetch ports')
        }

        const data = await response.json()

        setPorts({
          origins: data.origins || [],
          destinations: data.destinations || []
        })

        setShipment(prev => ({
          ...prev,
          origin: (data.origins || []).includes(prev.origin)
            ? prev.origin
            : (data.origins || [])[0] || '',
          destination: (data.destinations || []).includes(prev.destination)
            ? prev.destination
            : (data.destinations || [])[0] || ''
        }))
      } catch (error) {
        setPortsError('Unable to load ports. Check that the backend is running.')
      } finally {
        setPortsLoading(false)
      }
    }

    fetchPorts()
  }, [])

  // Fetch route dataset summary
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setSummaryLoading(true)
        setSummaryError('')

        const response = await fetch(SUMMARY_API_URL)

        if (!response.ok) {
          throw new Error('Could not fetch dataset summary')
        }

        setRouteSummary(await response.json())
      } catch (error) {
        setSummaryError('Unable to load route dataset statistics.')
      } finally {
        setSummaryLoading(false)
      }
    }

    fetchSummary()
  }, [])

  // Save route analysis count
  useEffect(() => {
    localStorage.setItem('miq_route_analyses', String(routeAnalyses))
  }, [routeAnalyses])

  // Fetch registered customers
  const fetchAdminUsers = async () => {
    try {
      setUsersLoading(true)
      setUsersError('')

      const response = await fetch(ADMIN_USERS_API_URL)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to fetch registered customers.')
      }

      setUsers(data.users || [])
    } catch (error) {
      setUsersError(error.message || 'Unable to load registered customers.')
    } finally {
      setUsersLoading(false)
    }
  }

  // Fetch all quotations for admin
  const fetchAdminQuotations = async () => {
    try {
      setAdminQuotesLoading(true)
      setAdminQuotesError('')

      const response = await fetch(ADMIN_QUOTATIONS_API_URL)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to fetch quotations.')
      }

      const formatted = (data.quotations || []).map(q => ({
        ...q,
        route_result: parseRouteResult(q.route_result)
      }))

      setAdminQuotations(formatted)
    } catch (error) {
      setAdminQuotesError(error.message || 'Unable to load quotations.')
    } finally {
      setAdminQuotesLoading(false)
    }
  }

  // Fetch quotation counts
  const fetchQuotationSummary = async () => {
    try {
      const response = await fetch(ADMIN_SUMMARY_API_URL)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to fetch quotation summary.')
      }

      setQuotationSummary({
        total: data.total || 0,
        pending: data.pending || 0,
        approved: data.approved || 0,
        rejected: data.rejected || 0
      })
    } catch (error) {
      console.error('Quotation summary error:', error)
    }
  }

  // Load admin data when admin opens the portal
  useEffect(() => {
    if (
      currentUser?.role === 'admin' &&
      ['admin', 'users', 'allquotes'].includes(page)
    ) {
      fetchAdminUsers()
      fetchAdminQuotations()
      fetchQuotationSummary()
    }
  }, [currentUser, page])

  // Fetch customer quotation history
  const fetchCustomerQuotations = async (userId, userName, userEmail) => {
    try {
      const response = await fetch(`${QUOTATIONS_API_URL}/${userId}`)

      if (!response.ok) {
        throw new Error('Unable to retrieve quotations')
      }

      const data = await response.json()

      const formattedQuotes = data.map(q => ({
        id: `MIQ-${q.id}`,
        quotationId: q.id,
        date: q.created_at,
        customer: userName,
        email: userEmail,
        shipment: {
          origin: q.origin,
          destination: q.destination,
          cargo_type: q.cargo_type,
          containers: q.containers
        },
        selectedOption: q.selected_option || 'balanced',
        status: q.status || 'pending',
        adminNote: q.admin_note || '',
        result: parseRouteResult(q.route_result)
      }))

      setQuotations(formattedQuotes)
    } catch (error) {
      console.error('Quotation loading error:', error)
      setMessage('Unable to load your quotation history.')
    }
  }

  // Refresh customer quotations on login
  useEffect(() => {
    if (currentUser?.role === 'customer') {
      fetchCustomerQuotations(
        currentUser.id,
        currentUser.name,
        currentUser.email
      )
    } else {
      setQuotations([])
    }
  }, [currentUser])

  const go = (next) => {
    setMessage('')
    setResult(null)
    setPage(next)
    window.scrollTo(0, 0)
  }
    // Registration
  const registerUser = async (e) => {
    e.preventDefault()

    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(REGISTER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...register,
          email: register.email.trim().toLowerCase()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Registration failed.')
      }

      setCurrentUser(data.user)
      setRegister({
        name: '',
        country: '',
        phone: '',
        email: '',
        password: ''
      })

      go('dashboard')
    } catch (error) {
      setMessage(error.message || 'Unable to register. Check your backend.')
    } finally {
      setLoading(false)
    }
  }

  // Login
  const loginUser = async (e) => {
    e.preventDefault()

    setLoading(true)
    setMessage('')

    try {
      const email = login.email.trim().toLowerCase()

      // Demo admin login
      if (
        email === ADMIN.email &&
        login.password === 'Admin@123'
      ) {
        setCurrentUser(ADMIN)
        setLogin({ email: '', password: '' })
        go('admin')
        return
      }

      const response = await fetch(LOGIN_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password: login.password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Incorrect email or password.')
      }

      setCurrentUser(data.user)
      setLogin({ email: '', password: '' })
      go('dashboard')
    } catch (error) {
      setMessage(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Logout
  const logout = () => {
    setCurrentUser(null)
    setLogin({ email: '', password: '' })
    setQuotations([])
    setAdminQuotations([])
    setUsers([])
    go('home')
  }

  // Generate and submit quotation
  const generateQuotation = async (e) => {
    e.preventDefault()

    setLoading(true)
    setMessage('')
    setResult(null)

    try {
      // Prepare common shipment details
      const quotationRequest = {
        origin: shipment.origin,
        destination: shipment.destination,
        cargo_type: shipment.cargo_type,
        containers: Number(shipment.containers)
      }

      // Step 1: Analyze all available routes
      // This provides Cheapest, Fastest and Balanced comparisons.
      const routeResponse = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(quotationRequest)
      })

      const routeData = await routeResponse.json()

      if (!routeResponse.ok) {
        throw new Error(routeData.detail || 'Route analysis failed.')
      }

      if (routeData.status !== 'success') {
        throw new Error(routeData.message || 'No matching route was found.')
      }

      // Get the route selected by the customer.
      const selectedRoute = routeData[`${selectedOption}_recommendation`]

      if (!selectedRoute || !selectedRoute.route_id) {
        throw new Error('Selected route information is unavailable.')
      }

      const selectedRouteId = selectedRoute.route_id

      // Step 2: Generate the official freight quotation using the selected route.
      const quotationResponse = await fetch(QUOTATION_GENERATE_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...quotationRequest,
          selected_route_id: selectedRouteId
        })
      })

      const quotationData = await quotationResponse.json()

      if (!quotationResponse.ok) {
        throw new Error(
          quotationData.detail || 'Freight quotation generation failed.'
        )
      }

      if (quotationData.status !== 'success') {
        throw new Error(
          quotationData.message || 'Unable to generate freight quotation.'
        )
      }

      // Step 3: Combine route comparison and generated quotation.
      // Keep the route analysis fields so existing comparison cards work.
      const combinedResult = {
        ...routeData,
        quotation: quotationData,
        selected_option: selectedOption
      }

      // Step 4: Save the combined result for the customer and admin.
      const saveResponse = await fetch(QUOTATIONS_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: currentUser.id,
          origin: shipment.origin,
          destination: shipment.destination,
          cargo_type: shipment.cargo_type,
          containers: Number(shipment.containers),
          selected_option: selectedOption,
          route_result: combinedResult
        })
      })

      const saveData = await saveResponse.json()

      if (!saveResponse.ok) {
        throw new Error(saveData.detail || 'Could not save quotation.')
      }

      setRouteAnalyses(prev => prev + 1)

      setResult(combinedResult)

      // Step 5: Refresh customer quotation history
      await fetchCustomerQuotations(
        currentUser.id,
        currentUser.name,
        currentUser.email
      )

      setMessage(
        `Quotation submitted successfully! ID: MIQ-${saveData.quotation_id}. Waiting for admin approval.`
      )
    } catch (error) {
      setMessage(error.message || 'Unable to generate quotation.')
    } finally {
      setLoading(false)
    }
  }

  // Admin approves or rejects quotation
  const updateQuotationStatus = async (quotationId, status) => {
    const action = status === 'approved' ? 'approve' : 'reject'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} quotation MIQ-${quotationId}?`
    )

    if (!confirmed) return

    try {
      setReviewingQuotation(quotationId)

      const response = await fetch(
        `${ADMIN_QUOTATIONS_API_URL}/${quotationId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            status,
            admin_note:
              status === 'approved'
                ? 'Quotation approved by admin.'
                : 'Quotation rejected by admin.'
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to update quotation.')
      }

      setMessage(data.message || 'Quotation status updated.')

      await fetchAdminQuotations()
      await fetchQuotationSummary()
    } catch (error) {
      setMessage(error.message || 'Unable to update quotation status.')
    } finally {
      setReviewingQuotation(null)
    }
  }

  // ROUTE SCORE BREAKDOWN COMPONENT
  const ScoreBreakdown = ({
    breakdown,
    title = 'Route Score Breakdown'
  }) => {
    const factors = [
      {
        id: 'transit_time',
        label: 'Transit Time'
      },
      {
        id: 'distance',
        label: 'Distance'
      },
      {
        id: 'transhipments',
        label: 'Transhipments'
      }
    ]

    const hasBreakdown =
      breakdown &&
      factors.some(factor => breakdown[factor.id])

    // Add the weighted contributions before formatting the final score.
    // This avoids the previous string-concatenation issue.
    const finalScore = hasBreakdown
      ? factors.reduce((total, factor) => {
          return total + Number(breakdown[factor.id]?.weighted_score ?? 0)
        }, 0)
      : null

    return (
      <div
        style={{
          marginTop: '18px',
          padding: '18px',
          borderRadius: '12px',
          background: '#f5faf9',
          border: '1px solid #dcece9',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        <h4
          style={{
            margin: '0 0 10px',
            color: '#176b65',
            fontSize: '16px'
          }}
        >
          {title}
        </h4>

        <p
          style={{
            fontSize: '12px',
            lineHeight: '1.6',
            color: '#64748b',
            margin: '0 0 14px'
          }}
        >
          Lower normalized scores indicate better route performance.
          Each factor contributes to the final balanced score according
          to its assigned weight.
        </p>

        {!hasBreakdown ? (
          <p className="muted" style={{ margin: 0, lineHeight: '1.6' }}>
            Score breakdown is not available for this older quotation.
            Generate a new quotation to view the detailed scores.
          </p>
        ) : (
          <>
            {factors.map(factor => {
              const item = breakdown[factor.id]

              if (!item) return null

              const normalizedScore =
                Number(item.normalized_score ?? 0)

              const weightedScore =
                Number(item.weighted_score ?? 0)

              const weight =
                Number(item.weight ?? 0) * 100

              return (
                <div
                  key={factor.id}
                  style={{
                    padding: '12px 0',
                    borderBottom: '1px solid #e2e8f0'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                      marginBottom: '9px'
                    }}
                  >
                    <strong style={{ fontSize: '13px', color: '#1e293b' }}>
                      {factor.label}
                    </strong>

                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#475569',
                        background: '#e5f1ef',
                        padding: '4px 9px',
                        borderRadius: '20px'
                      }}
                    >
                      Weight: {weight.toFixed(0)}%
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                      gap: '8px',
                      fontSize: '12px',
                      color: '#475569'
                    }}
                  >
                    <div>
                      <span style={{ display: 'block', marginBottom: '3px' }}>
                        Normalized score
                      </span>
                      <strong style={{ color: '#1e293b' }}>
                        {normalizedScore.toFixed(4)}
                      </strong>
                    </div>

                    <div>
                      <span style={{ display: 'block', marginBottom: '3px' }}>
                        Weighted contribution
                      </span>
                      <strong style={{ color: '#1e293b' }}>
                        {weightedScore.toFixed(4)}
                      </strong>
                    </div>
                  </div>

                  <div
                    style={{
                      height: '7px',
                      background: '#dce8e6',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      marginTop: '10px'
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(0, normalizedScore * 100))}%`,
                        height: '100%',
                        background: '#168b83',
                        borderRadius: '10px'
                      }}
                    />
                  </div>
                </div>
              )
            })}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginTop: '16px',
                padding: '13px',
                background: '#e5f3f0',
                borderRadius: '9px',
                flexWrap: 'wrap'
              }}
            >
              <div>
                <strong style={{ display: 'block', color: '#176b65' }}>
                  Final Balanced Score
                </strong>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  Sum of weighted contributions
                </span>
              </div>

              <strong
                style={{
                  color: '#176b65',
                  fontSize: '22px',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {finalScore.toFixed(3)}
              </strong>
            </div>
          </>
        )}
      </div>
    )
  }
    // Header
  const Header = () => (
    <header className="navbar">
      <a
        className="brand"
        href="#home"
        onClick={(e) => {
          e.preventDefault()
          go('home')
        }}
      >
        <span className="brand-icon">MI</span>

        <span className="brand-text">
          <strong>MaritimeIQ</strong>
          <small>Connecting trade, Intelligently</small>
        </span>
      </a>

      <nav className="nav-links">
        <a href="#about">About</a>
        <a href="#services">Services</a>
        <a href="#routes">Routes</a>
      </nav>

      <div className="nav-actions">
        <button className="login-link" onClick={() => go('login')}>
          Login
        </button>

        <button className="register-button" onClick={() => go('register')}>
          Create Account
        </button>
      </div>
    </header>
  )

  // Sidebar
  const Sidebar = ({ admin = false }) => (
    <aside className="portal-sidebar">
      <div className="portal-brand">
        <span className="portal-logo">MI</span>
        <span>MaritimeIQ</span>
      </div>

      <p className="sidebar-caption">
        {admin ? 'ADMIN PANEL' : 'CUSTOMER PORTAL'}
      </p>

      {(admin
       ? [
            ['Overview', 'admin'],
            ['Analytics', 'analytics'],
            ['Manage Users', 'users'],
            ['All Quotations', 'allquotes']
         ]
        : [
            ['Overview', 'dashboard'],
            ['New Quotation', 'newquote'],
            ['My Quotations', 'myquotes'],
            ['My Profile', 'profile']
          ]
      ).map(([label, target]) => (
        <button
          key={target}
          className={'side-link ' + (page === target ? 'active' : '')}
          onClick={() => go(target)}
        >
          {label}
        </button>
      ))}

      <button className="side-link logout" onClick={logout}>
        Logout
      </button>
    </aside>
  )

  // Cheapest, Fastest and Balanced cards
  const QuoteCards = ({ quote, selectable = false }) => {
    const data = quote.result || quote

    const cards = [
      {
        id: 'cheapest',
        label: 'CHEAPEST',
        route: data.cheapest_recommendation,
        price: data.cheapest_quotation
      },
      {
        id: 'fastest',
        label: 'FASTEST',
        route: data.fastest_recommendation,
        price: data.fastest_quotation
      },
      {
        id: 'balanced',
        label: 'BALANCED',
        route: data.balanced_recommendation,
        price: data.balanced_quotation
      }
    ]

    return (
      <div className="quote-grid">
        {cards.map(card => {
          const route = card.route
          const price = card.price

          if (!route || !price) return null

          const isSelected = selectedOption === card.id

          return (
            <div
              className={`quote-card ${isSelected && selectable ? 'selected-quote-card' : ''}`}
              key={card.id}
              style={{
                border: isSelected && selectable
                  ? '2px solid #168b83'
                  : undefined
              }}
            >
              <span className="quote-label">{card.label}</span>

              {isSelected && selectable && (
                <p><strong>✓ Selected</strong></p>
              )}

              <h3>{route.route_id}</h3>

              <p>
                Transit time:
                <strong> {route.transit_time_days} days</strong>
              </p>

              <p>
                Distance:
                <strong> {route.distance_km} km</strong>
              </p>

              <p>
                Transhipments:
                <strong> {route.transhipments}</strong>
              </p>

              <div className="quote-price">
                {price.total_freight}
                <small> freight units</small>
              </div>

              <p className="muted">
                Per container: {price.base_freight_per_container}
              </p>

              <ScoreBreakdown
                breakdown={route.score_breakdown}
                title={`${card.label} Route Score Breakdown`}
              />

              

              {selectable && (
                <button
                  type="button"
                  className={isSelected ? 'primary-button' : 'secondary-button'}
                  onClick={() => setSelectedOption(card.id)}
                >
                  {isSelected ? 'Selected ✓' : `Choose ${card.label}`}
                </button>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  // Status display
  const StatusLabel = ({ status }) => {
    const normalized = (status || 'pending').toLowerCase()

    const colors = {
      pending: '#b7791f',
      approved: '#16834a',
      rejected: '#c0392b'
    }

    return (
      <span
        style={{
          display: 'inline-block',
          padding: '6px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: '700',
          textTransform: 'uppercase',
          color: colors[normalized] || '#555',
          background:
            normalized === 'approved'
              ? '#e4f5eb'
              : normalized === 'rejected'
                ? '#fde8e7'
                : '#fff4d9'
        }}
      >
        {normalized}
      </span>
    )
  }

  // HOME PAGE
  if (page === 'home') {
    return (
      <div className="website">
        <Header />

        <main>
          <section className="hero-section">
            <div className="hero-content">
              <div className="eyebrow">
                INTELLIGENT MARITIME FREIGHT PLATFORM
              </div>

              <h1>
                Smarter Shipping.
                <br />
                <span>Better Trade Decisions.</span>
              </h1>

              <p className="hero-description">
                Discover suitable shipping routes, compare freight
                costs and estimate transit times with intelligent
                recommendations.
              </p>

              <div className="hero-actions">
                <button className="primary-button" onClick={() => go('register')}>
                  Get Started →
                </button>

                <button
                  className="secondary-button"
                  onClick={() =>
                    document.getElementById('about')?.scrollIntoView({
                      behavior: 'smooth'
                    })
                  }
                >
                  Explore Platform
                </button>
              </div>

              <div className="hero-note">
                01 Route Intelligence　 02 Freight Estimation　
                03 Smart Recommendations
              </div>
            </div>

            <div className="hero-visual">
              <h3>MARITIMEIQ / SHIPPING INTELLIGENCE</h3>

              <div className="route-visual">
                <p>ORIGIN</p>
                <h2>Chennai</h2>
                <p>SEA ROUTE　 → → →</p>
                <p>DESTINATION</p>
                <h2>Dubai</h2>
                <hr />
                <p>Route options　 Multiple</p>
                <p>Comparison　 AI Assisted</p>
                <p>Estimation　 Freight + Time</p>
              </div>
            </div>
          </section>

          <section className="content-section" id="about">
            <div className="section-label">ABOUT OUR PLATFORM</div>
            <h2>Making maritime decisions simpler and smarter.</h2>
            <p>
              MaritimeIQ helps businesses compare available shipping
              routes, estimated transit times and freight costs before
              choosing a suitable shipping option.
            </p>
          </section>

          <section className="content-section" id="services">
            <div className="section-label">WHAT WE OFFER</div>
            <h2>Our Services</h2>

            <div className="service-grid">
              {[
                'Shipping Route Analysis',
                'Freight Cost Estimation',
                'Transit Time Estimation',
                'AI Route Recommendations'
              ].map(x => (
                <article className="service-card" key={x}>
                  <h3>{x}</h3>
                  <p>Make informed maritime shipping decisions.</p>
                </article>
              ))}
            </div>
          </section>

          <section className="content-section" id="routes">
            <div className="section-label">SHIPPING ROUTES</div>
            <h2>Explore shipping connections</h2>
            <p>
              Chennai → Dubai　 |　 Chennai → Singapore　
              |　 Chennai → Rotterdam　 |　 Mumbai → Singapore
            </p>

            <button className="primary-button" onClick={() => go('register')}>
              Request a quotation →
            </button>
          </section>
        </main>

        <footer className="footer">
          © 2026 MaritimeIQ. Connecting trade, Intelligently.
        </footer>
      </div>
    )
  }
    // LOGIN AND REGISTRATION
  if (page === 'login' || page === 'register') {
    return (
      <div className="auth-page">
        <button className="back-home" onClick={() => go('home')}>
          ← Back to Home
        </button>

        <form
          className="auth-card"
          onSubmit={page === 'login' ? loginUser : registerUser}
        >
          <div className="brand-icon">MI</div>

          <h2>
            {page === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>

          <p>
            {page === 'login'
              ? 'Sign in to your MaritimeIQ portal.'
              : 'Join MaritimeIQ to manage your shipments.'}
          </p>

          {page === 'register' && (
            <>
              <label>Full name</label>
              <input
                required
                value={register.name}
                onChange={e => setRegister({ ...register, name: e.target.value })}
                placeholder="Your full name"
              />

              <label>Country</label>
              <input
                required
                value={register.country}
                onChange={e => setRegister({ ...register, country: e.target.value })}
                placeholder="Country"
              />

              <label>Phone number</label>
              <input
                required
                value={register.phone}
                onChange={e => setRegister({ ...register, phone: e.target.value })}
                placeholder="Phone number"
              />
            </>
          )}

          <label>Work email</label>
          <input
            required
            type="email"
            value={page === 'login' ? login.email : register.email}
            onChange={e =>
              page === 'login'
                ? setLogin({ ...login, email: e.target.value })
                : setRegister({ ...register, email: e.target.value })
            }
            placeholder="name@company.com"
          />

          <label>Password</label>
          <input
            required
            minLength={page === 'register' ? 8 : undefined}
            type="password"
            value={page === 'login' ? login.password : register.password}
            onChange={e =>
              page === 'login'
                ? setLogin({ ...login, password: e.target.value })
                : setRegister({ ...register, password: e.target.value })
            }
            placeholder="Enter password"
          />

          {message && <p className="notice">{message}</p>}

          <button
            className="primary-button full-button"
            type="submit"
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : page === 'login'
                ? 'Login'
                : 'Create Account'}
          </button>

          <p className="auth-switch">
            {page === 'login' ? 'New to MaritimeIQ? ' : 'Already registered? '}
            <button
              type="button"
              onClick={() => go(page === 'login' ? 'register' : 'login')}
            >
              {page === 'login' ? 'Create account' : 'Login'}
            </button>
          </p>

          {page === 'login' && (
            <p className="muted">
              Admin demo: admin@maritimeiq.com / Admin@123
            </p>
          )}
        </form>
      </div>
    )
  }

  // LOGIN CHECK
  if (!currentUser) {
    return (
      <div className="auth-page">
        <h2>Please login first.</h2>
        <button className="primary-button" onClick={() => go('login')}>
          Login
        </button>
      </div>
    )
  }

  // ADMIN PAGES
  if (
    currentUser.role === 'admin' &&
   ['admin', 'analytics', 'users', 'allquotes'].includes(page)
  ) {
    const totalRoutes = routeSummary?.total_routes ?? '—'
    const totalOrigins = routeSummary?.total_origins ?? ports.origins.length
    const totalDestinations =
      routeSummary?.total_destinations ?? ports.destinations.length
    const availableRoutes = routeSummary?.available_routes ?? '—'

    return (
      <div className="portal-layout">
        <Sidebar admin />

        <main className="portal-main">
          <div className="portal-top">
            <div>
              <span className="section-label">ADMINISTRATION</span>
              <h1>
                {page === 'admin'
  ? 'Admin Overview'
  : page === 'analytics'
    ? 'Analytical Dashboard'
    : page === 'users'
      ? 'Manage Users'
      : 'All Quotations'}
              </h1>
            </div>

            <span>Administrator: {currentUser.name}</span>
          </div>

          {message && <p className="notice">{message}</p>}

          {/* ADMIN OVERVIEW */}
          {page === 'admin' && (
            <>
              <div className="stat-grid">
                <div className="stat-card">
                  <span>REGISTERED USERS</span>
                  <h2>{usersLoading ? '...' : users.length}</h2>
                  <p>Customer accounts from the database</p>
                </div>

                <div className="stat-card">
                  <span>TOTAL QUOTATIONS</span>
                  <h2>{quotationSummary.total}</h2>
                  <p>All customer quotation requests</p>
                </div>

                <div className="stat-card">
                  <span>PENDING APPROVAL</span>
                  <h2>{quotationSummary.pending}</h2>
                  <p>Waiting for admin review</p>
                </div>

                <div className="stat-card">
                  <span>APPROVED</span>
                  <h2>{quotationSummary.approved}</h2>
                  <p>Approved customer quotations</p>
                </div>

                <div className="stat-card">
                  <span>REJECTED</span>
                  <h2>{quotationSummary.rejected}</h2>
                  <p>Rejected customer quotations</p>
                </div>

                <div className="stat-card">
                  <span>TOTAL ROUTES</span>
                  <h2>{summaryLoading ? '...' : totalRoutes}</h2>
                  <p>Routes in CSV dataset</p>
                </div>

                <div className="stat-card">
                  <span>ROUTE ANALYSES</span>
                  <h2>{routeAnalyses}</h2>
                  <p>Analysis requests on this browser</p>
                </div>
              </div>

              {usersError && <p className="notice">{usersError}</p>}
              {adminQuotesError && <p className="notice">{adminQuotesError}</p>}

              <div className="data-panel">
                <div className="data-row">
                  <div>
                    <h2>Quotation Requests</h2>
                    <p className="muted">
                      Review customer quotations and respond to pending requests.
                    </p>
                  </div>

                  <button
                    className="primary-button"
                    onClick={() => go('allquotes')}
                  >
                    Review Quotations →
                  </button>
                </div>

                {adminQuotesLoading ? (
                  <p>Loading quotations...</p>
                ) : adminQuotations.filter(q => q.status === 'pending').length === 0 ? (
                  <p>No pending quotations right now.</p>
                ) : (
                  adminQuotations
                    .filter(q => q.status === 'pending')
                    .slice(0, 5)
                    .map(q => (
                      <div className="data-row" key={q.id}>
                        <div>
                          <strong>MIQ-{q.id}</strong>
                          <p>{q.customer_name} · {q.customer_email}</p>
                        </div>

                        <span>{q.origin} → {q.destination}</span>
                        <StatusLabel status={q.status} />
                      </div>
                    ))
                )}
              </div>

              <div className="data-panel">
                <h2>Route Dataset Overview</h2>

                {summaryError && <p className="notice">{summaryError}</p>}

                <div className="stat-grid">
                  <div className="stat-card">
                    <span>ORIGIN PORTS</span>
                    <h2>{totalOrigins}</h2>
                  </div>

                  <div className="stat-card">
                    <span>DESTINATION PORTS</span>
                    <h2>{totalDestinations}</h2>
                  </div>

                  <div className="stat-card">
                    <span>AVAILABLE ROUTES</span>
                    <h2>{availableRoutes}</h2>
                  </div>
                </div>

                <p className="muted">
                  Dataset source: app/data/routes.csv
                </p>
              </div>

              <div className="data-panel">
                <h2>Routing Engine Configuration</h2>
                <p className="muted">
                  Intended balanced route evaluation weights
                </p>

                {[
                  ['Transit Time', 40],
                  ['Distance', 25],
                  ['Transhipments', 35]
                ].map(([label, weight]) => (
                  <div className="data-row" key={label}>
                    <strong>{label}</strong>
                    <div style={{ flex: 1, margin: '0 16px' }}>
                      <div
                        style={{
                          height: '9px',
                          background: '#e5e7eb',
                          borderRadius: '10px',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            width: `${weight}%`,
                            height: '100%',
                            background: '#168b83',
                            borderRadius: '10px'
                          }}
                        />
                      </div>
                    </div>
                    <strong>{weight}%</strong>
                  </div>
                ))}
              </div>

              <div className="data-panel">
                <h2>Available Ports</h2>

                {portsLoading ? (
                  <p>Loading ports...</p>
                ) : portsError ? (
                  <p className="notice">{portsError}</p>
                ) : (
                  <>
                    <p><strong>Origins</strong></p>
                    <p>{ports.origins.join(' · ')}</p>
                    <p><strong>Destinations</strong></p>
                    <p>{ports.destinations.join(' · ')}</p>
                  </>
                )}
              </div>

              <div className="data-panel">
                <h2>Admin Account Status</h2>
                <div className="data-row">
                  <div>
                    <strong>{currentUser.name}</strong>
                    <p>{currentUser.email}</p>
                  </div>
                  <span>Active · Demo Admin</span>
                </div>
                <p className="muted">
                  Admin login is still using temporary frontend demo credentials.
                </p>
              </div>
            </>
          )}
                    {/* ANALYTICAL DASHBOARD */}
          {page === 'analytics' && (
            <AnalyticsDashboard
              quotations={adminQuotations}
              users={users}
            />
          )}
                    {/* MANAGE USERS */}
          {page === 'users' && (
            <div className="data-panel">
              <div className="data-row">
                <div>
                  <h2>Registered Customers</h2>
                  <p className="muted">
                    Customer accounts retrieved from SQLite.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={fetchAdminUsers}
                  disabled={usersLoading}
                >
                  {usersLoading ? 'Loading...' : 'Refresh Users'}
                </button>
              </div>

              <div className="stat-card">
                <span>TOTAL REGISTERED CUSTOMERS</span>
                <h2>{usersLoading ? '...' : users.length}</h2>
              </div>

              {usersError && <p className="notice">{usersError}</p>}

              {usersLoading ? (
                <p>Loading registered customers...</p>
              ) : users.length === 0 ? (
                <p>No registered customers found.</p>
              ) : (
                users.map(user => (
                  <div className="data-row" key={user.id}>
                    <div>
                      <strong>{user.name}</strong>
                      <p>{user.email}</p>
                      <p className="muted">Customer ID: {user.id}</p>
                    </div>

                    <div>
                      <p><strong>Country</strong></p>
                      <span>{user.country || '—'}</span>
                    </div>

                    <div>
                      <p><strong>Phone</strong></p>
                      <span>{user.phone || '—'}</span>
                    </div>

                    <div>
                      <p><strong>Registered on</strong></p>
                      <span>
                        {user.created_at
                          ? new Date(user.created_at).toLocaleDateString()
                          : '—'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ALL QUOTATIONS AND ADMIN ACTIONS */}
          {page === 'allquotes' && (
            <div className="data-panel">
              <div className="data-row">
                <div>
                  <h2>All Customer Quotations</h2>
                  <p className="muted">
                    Review requests and approve or reject pending quotations.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => {
                    fetchAdminQuotations()
                    fetchQuotationSummary()
                  }}
                  disabled={adminQuotesLoading}
                >
                  {adminQuotesLoading ? 'Loading...' : 'Refresh'}
                </button>
              </div>

              <div className="stat-grid">
                <div className="stat-card">
                  <span>TOTAL</span>
                  <h2>{quotationSummary.total}</h2>
                </div>
                <div className="stat-card">
                  <span>PENDING</span>
                  <h2>{quotationSummary.pending}</h2>
                </div>
                <div className="stat-card">
                  <span>APPROVED</span>
                  <h2>{quotationSummary.approved}</h2>
                </div>
                <div className="stat-card">
                  <span>REJECTED</span>
                  <h2>{quotationSummary.rejected}</h2>
                </div>
              </div>

              {adminQuotesError && (
                <p className="notice">{adminQuotesError}</p>
              )}

              {adminQuotesLoading ? (
                <p>Loading customer quotations...</p>
              ) : adminQuotations.length === 0 ? (
                <p>No customer quotations found.</p>
              ) : (
                adminQuotations.map(q => {
                  const chosenOption = q.selected_option || 'balanced'

                  const chosenRecommendation =
                    q.route_result?.[`${chosenOption}_recommendation`]

                  return (
                    <div className="data-panel" key={q.id}>
                      <div className="data-row">
                        <div>
                          <h3>MIQ-{q.id}</h3>
                          <p><strong>{q.customer_name}</strong></p>
                          <p>{q.customer_email}</p>
                        </div>

                        <StatusLabel status={q.status} />
                      </div>

                      <hr />

                      <p>
                        <strong>Shipment:</strong> {q.origin} → {q.destination}
                      </p>
                      <p><strong>Cargo:</strong> {q.cargo_type}</p>
                      <p><strong>Containers:</strong> {q.containers}</p>
                      <p>
                        <strong>Customer's choice:</strong>{' '}
                        {chosenOption.toUpperCase()}
                      </p>

                      <p>
                        <strong>Recommended route:</strong>{' '}
                        {chosenRecommendation?.route_id ||
                          q.route_result?.recommended_route ||
                          'Not available'}
                      </p>

                      <ScoreBreakdown
                        breakdown={chosenRecommendation?.score_breakdown}
                        title={`${chosenOption.toUpperCase()} Route Score Breakdown`}
                      />


{/* ADMIN FINANCIAL & PRICING BREAKDOWN */}
{(q.route_result?.quotation ||
  q.route_result?.quotation_result) && (
  <div className="data-panel">
    {(() => {
      const quotation =
        q.route_result.quotation ||
        q.route_result.quotation_result

      const money = value =>
        '$' + Number(value ?? 0).toLocaleString('en-US', {
          maximumFractionDigits: 2
        })

      const margin = quotation.actual_margin_percent

      return (
        <>
          <h3>Financial & Pricing Breakdown</h3>

          <h4>Freight Charges</h4>

          <p>Freight per Container: <strong>{money(quotation.freight_per_container_usd)}</strong></p>
          <p>Total Freight: <strong>{money(quotation.total_freight_usd)}</strong></p>
          <p>Fuel Surcharge: <strong>{money(quotation.fuel_surcharge_usd)}</strong></p>
          <p>Port Charges: <strong>{money(quotation.port_charge_usd)}</strong></p>
          <p>Risk Surcharge: <strong>{money(quotation.risk_surcharge_usd)}</strong></p>
          <p>Demand Factor: <strong>{quotation.demand_factor ?? '—'}</strong></p>

          <hr />

          <h4>Cost Analysis</h4>

          <p>Operating Cost per Container: <strong>{money(quotation.operating_cost_per_container_usd)}</strong></p>
          <p>Adjusted Cost per Container: <strong>{money(quotation.adjusted_cost_per_container_usd)}</strong></p>
          <p>Total Adjusted Cost: <strong>{money(quotation.total_adjusted_cost_usd)}</strong></p>
          <p>Target Margin: <strong>{quotation.target_margin_percent ?? '—'}%</strong></p>

          <hr />

          <h4>Selling Price & Profit</h4>

          <p>Selling Price per Container: <strong>{money(quotation.selling_price_per_container_usd)}</strong></p>
          <p>Total Quotation: <strong>{money(quotation.total_quotation_usd)}</strong></p>
          <p>Profit per Container: <strong>{money(quotation.profit_per_container_usd)}</strong></p>
          <p>Total Estimated Profit: <strong>{money(quotation.total_profit_usd)}</strong></p>

          <hr />

          <div className="data-row">
            <strong>Actual Profit Margin</strong>
            <strong>
              {margin !== null && margin !== undefined && margin !== ''
                ? `${Number(margin).toFixed(2)}%`
                : '—'}
            </strong>
          </div>
        </>
      )
    })()}
  </div>
)}


                      <p>
                        <strong>Submitted:</strong>{' '}
                        {q.created_at
                          ? new Date(q.created_at).toLocaleString()
                          : '—'}
                      </p>

                      {q.admin_note && (
                        <p><strong>Admin note:</strong> {q.admin_note}</p>
                      )}

                      {q.status === 'pending' && (
                        <div className="hero-actions">
                          <button
                            className="primary-button"
                            disabled={reviewingQuotation === q.id}
                            onClick={() => updateQuotationStatus(q.id, 'approved')}
                          >
                            {reviewingQuotation === q.id
                              ? 'Updating...'
                              : 'Approve'}
                          </button>

                          <button
                            className="secondary-button"
                            disabled={reviewingQuotation === q.id}
                            onClick={() => updateQuotationStatus(q.id, 'rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      )}

                      {q.status !== 'pending' && (
                        <p className="muted">
                          This quotation has already been reviewed.
                        </p>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </main>
      </div>
    )
  }


  // CUSTOMER PAGES
  return (
    <div className="portal-layout">
      <Sidebar />

      <main className="portal-main">
        <div className="portal-top">
          <div>
            <span className="section-label">CUSTOMER PORTAL</span>

            <h1>
              {page === 'dashboard'
                ? 'Welcome, ' + currentUser.name
                : page === 'newquote'
                  ? 'Create New Quotation'
                  : page === 'myquotes'
                    ? 'My Quotations'
                    : 'My Profile'}
            </h1>
          </div>

          <span>{currentUser.email}</span>
        </div>

        {/* CUSTOMER DASHBOARD */}
        {page === 'dashboard' && (
          <>
            <div className="stat-grid">
              <div className="stat-card">
                <span>MY QUOTATIONS</span>
                <h2>{quotations.length}</h2>
              </div>

              <div className="stat-card">
                <span>PENDING</span>
                <h2>
                  {quotations.filter(q => q.status === 'pending').length}
                </h2>
              </div>

              <div className="stat-card">
                <span>APPROVED</span>
                <h2>
                  {quotations.filter(q => q.status === 'approved').length}
                </h2>
              </div>

              <div className="stat-card">
                <span>REJECTED</span>
                <h2>
                  {quotations.filter(q => q.status === 'rejected').length}
                </h2>
              </div>
            </div>

            <div className="data-panel">
              <h2>Start a shipment quotation</h2>
              <p>
                Compare freight and transit options and select your preferred route.
              </p>
              <button
                className="primary-button"
                onClick={() => go('newquote')}
              >
                Create New Quotation →
              </button>
            </div>

            <div className="data-panel">
              <h2>Customer details</h2>
              <p>Name: {currentUser.name}</p>
              <p>Email: {currentUser.email}</p>
              <p>Country: {currentUser.country || '—'}</p>
              <p>Phone: {currentUser.phone || '—'}</p>
            </div>
          </>
        )}
                {/* NEW QUOTATION */}
        {page === 'newquote' && (
          <>
            <form
              className="data-panel quote-form"
              onSubmit={generateQuotation}
            >
              <h2>Shipment information</h2>

              <label>Origin Port</label>

              <select
                required
                value={shipment.origin}
                disabled={portsLoading || ports.origins.length === 0}
                onChange={e =>
                  setShipment({ ...shipment, origin: e.target.value })
                }
              >
                <option value="">
                  {portsLoading ? 'Loading origin ports...' : 'Select origin port'}
                </option>

                {ports.origins.map(port => (
                  <option key={port} value={port}>{port}</option>
                ))}
              </select>

              <label>Destination Port</label>

              <select
                required
                value={shipment.destination}
                disabled={portsLoading || ports.destinations.length === 0}
                onChange={e =>
                  setShipment({ ...shipment, destination: e.target.value })
                }
              >
                <option value="">
                  {portsLoading
                    ? 'Loading destination ports...'
                    : 'Select destination port'}
                </option>

                {ports.destinations.map(port => (
                  <option key={port} value={port}>{port}</option>
                ))}
              </select>

              {portsLoading && (
                <p className="muted">Loading ports from route dataset...</p>
              )}

              {portsError && <p className="notice">{portsError}</p>}

              <label>Cargo type</label>

              <select
                value={shipment.cargo_type}
                onChange={e =>
                  setShipment({ ...shipment, cargo_type: e.target.value })
                }
              >
                <option>Electronics</option>
                <option>Textiles</option>
                <option>Machinery</option>
                <option>Food Products</option>
                <option>General Cargo</option>
              </select>

              <label>Number of containers</label>

              <input
                type="number"
                min="1"
                required
                value={shipment.containers}
                onChange={e =>
                  setShipment({ ...shipment, containers: e.target.value })
                }
              />

              <hr />

              <h2>Choose your preferred route</h2>
              <p className="muted">
                You can compare all three recommendations after route analysis
                and select one before submitting your quotation.
              </p>

              <div className="quote-grid">
                {ROUTE_OPTIONS.map(option => (
                  <div
                    className="quote-card"
                    key={option.id}
                    onClick={() => setSelectedOption(option.id)}
                    style={{
                      cursor: 'pointer',
                      border: selectedOption === option.id
                        ? '2px solid #168b83'
                        : undefined
                    }}
                  >
                    <span className="quote-label">{option.badge}</span>
                    <h3>{option.title}</h3>
                    <p>{option.description}</p>

                    <button
                      type="button"
                      className={
                        selectedOption === option.id
                          ? 'primary-button'
                          : 'secondary-button'
                      }
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedOption(option.id)
                      }}
                    >
                      {selectedOption === option.id
                        ? 'Selected ✓'
                        : `Choose ${option.title}`}
                    </button>
                  </div>
                ))}
              </div>

              <p>
                <strong>Your selection:</strong>{' '}
                {selectedOption.toUpperCase()}
              </p>

              <button
                className="primary-button"
                type="submit"
                disabled={
                  loading ||
                  portsLoading ||
                  !!portsError ||
                  ports.origins.length === 0 ||
                  ports.destinations.length === 0
                }
              >
                {loading ? 'Generating...' : 'Generate & Submit Quotation →'}
              </button>

              {message && <p className="notice">{message}</p>}
            </form>

            {result && (
              <div className="data-panel">
                <h2>Quotation results</h2>

                <p>
                  Your selected option:
                  <strong> {selectedOption.toUpperCase()}</strong>
                </p>

                <p className="muted">
                  Your quotation has been submitted for admin approval.
                </p>
                

                
{result.quotation && (
  <>
    <h3>Generated Freight Quotation</h3>

    {/* Main quotation summary */}
    <div className="stat-grid">
      <div className="stat-card">
        <span>RECOMMENDED ROUTE</span>
        <h2>{result.quotation.recommended_route || '—'}</h2>
      </div>

      <div className="stat-card">
        <span>ROUTE SCORE</span>
        <h2>{result.quotation.route_score ?? '—'}</h2>
      </div>

      <div className="stat-card">
        <span>TRANSIT TIME</span>
        <h2>{result.quotation.transit_time_days ?? '—'} days</h2>
      </div>

      <div className="stat-card">
        <span>FREIGHT PER CONTAINER</span>
        <h2>
          ${Number(result.quotation.freight_per_container_usd || 0).toLocaleString('en-US')}
        </h2>
      </div>

      <div className="stat-card">
        <span>TOTAL FREIGHT (USD)</span>
        <h2>
          ${Number(result.quotation.total_freight_usd || 0).toLocaleString('en-US')}
        </h2>
      </div>
    </div>

    {/* Customer-visible freight charges */}
<div className="data-panel">
  <h3>Freight Charges</h3>

  <p>
    Fuel Surcharge:
    <strong> ${Number(result.quotation.fuel_surcharge_usd || 0).toLocaleString('en-US')}</strong>
  </p>

  <p>
    Port Charges:
    <strong> ${Number(result.quotation.port_charge_usd || 0).toLocaleString('en-US')}</strong>
  </p>

  <p>
    Risk Surcharge:
    <strong> ${Number(result.quotation.risk_surcharge_usd || 0).toLocaleString('en-US')}</strong>
  </p>

  <hr />

  <h3>Quotation Summary</h3>

  <p>
    Freight per Container:
    <strong> ${Number(result.quotation.freight_per_container_usd || 0).toLocaleString('en-US')}</strong>
  </p>

  <p>
    Total Freight:
    <strong> ${Number(result.quotation.total_freight_usd || 0).toLocaleString('en-US')}</strong>
  </p>

  <p>
    Total Quotation:
    <strong> ${Number(result.quotation.total_quotation_usd || 0).toLocaleString('en-US')}</strong>
  </p>
</div>
  </>
)}

                <h3>Compare all three route recommendations</h3>
                <QuoteCards quote={{ result }} selectable />
              </div>
            )}
          </>
        )}

        {/* CUSTOMER QUOTATIONS */}
        {page === 'myquotes' && (
          <div className="data-panel">
            <div className="data-row">
              <div>
                <h2>Quotation history</h2>
                <p className="muted">
                  Track the status of your submitted quotations.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() =>
                  fetchCustomerQuotations(
                    currentUser.id,
                    currentUser.name,
                    currentUser.email
                  )
                }
              >
                Refresh
              </button>
            </div>

            {quotations.length === 0 ? (
              <p>You haven't generated any quotations yet.</p>
            ) : (
              quotations.map(q => {
                const chosenOption = q.selectedOption || 'balanced'

                const chosenRecommendation =
                  q.result?.[`${chosenOption}_recommendation`]

                return (
                  <div className="data-panel" key={q.id}>
                    <div className="data-row">
                      <div>
                        <h3>{q.id}</h3>
                        <p>
                          {q.shipment.origin} → {q.shipment.destination}
                        </p>
                      </div>

                      <StatusLabel status={q.status} />
                    </div>

                    <p>
                      <strong>Cargo:</strong> {q.shipment.cargo_type}
                    </p>
                    <p>
                      <strong>Containers:</strong> {q.shipment.containers}
                    </p>
                    <p>
                      <strong>Your route choice:</strong>{' '}
                      {chosenOption.toUpperCase()}
                    </p>
                    <p>
                      <strong>Recommended route:</strong>{' '}
                      {chosenRecommendation?.route_id ||
                        q.result?.recommended_route ||
                        'Route recommendation'}
                    </p>
                    <p>
                      <strong>Submitted:</strong>{' '}
                      {q.date ? new Date(q.date).toLocaleString() : '—'}
                    </p>

                    <ScoreBreakdown
                      breakdown={chosenRecommendation?.score_breakdown}
                      title={`${chosenOption.toUpperCase()} Route Score Breakdown`}
                    />

                    {q.adminNote && (
                      <p>
                        <strong>Admin response:</strong> {q.adminNote}
                      </p>
                    )}

                    {q.status === 'pending' && (
                      <p className="muted">
                        Your quotation is waiting for admin approval.
                      </p>
                    )}

                    {q.status === 'approved' && (
                      <p className="muted">
                        Your quotation has been approved by the admin.
                      </p>
                    )}

                    {q.status === 'rejected' && (
                      <p className="muted">
                        Your quotation has been rejected by the admin.
                      </p>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* CUSTOMER PROFILE */}
        {page === 'profile' && (
          <div className="data-panel">
            <h2>Your account details</h2>
            <p><strong>Name:</strong> {currentUser.name}</p>
            <p><strong>Email:</strong> {currentUser.email}</p>
            <p>
              <strong>Country:</strong> {currentUser.country || '—'}
            </p>
            <p><strong>Phone:</strong> {currentUser.phone || '—'}</p>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
