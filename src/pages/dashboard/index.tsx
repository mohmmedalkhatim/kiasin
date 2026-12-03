import { retrieve } from "../../contexts/dashboard/functions/retrieve"
import { AppDispatch, RootState } from "../../contexts/store"
import CardContainer from "./containers/card_container"
import { useDispatch, useSelector } from "react-redux"
import CardContent from "./components/CardContent"
import MainGrid from "./containers/main_gird"
import { useParams } from "react-router-dom"
import Aside from "./components/aside"
import { useAsync } from "react-use"
import { useState, useEffect, useCallback } from "react"
import { bumpRevision } from "../../contexts/sheets"
import "./index.css"
import DashboardHeader from "./Header"
import { trackRecentDashboard } from "../../lib/storage"
import { getDensity, type DashboardDensity, dashboards } from "../../contexts/dashboard"
import { restore_card } from "../../contexts/dashboard/functions/card/restore"
import { IconArrowBack } from "@tabler/icons-react"

function Dashboard() {
  let { id } = useParams()
  let dispatch = useDispatch<AppDispatch>()
  let { edit, dashboard } = useSelector((state: RootState) => state.dashboard.active)
  let deletedCards = useSelector((state: RootState) => state.dashboard.deletedCards)
  let [density, setDensity] = useState<DashboardDensity>('default')

  useAsync(async () => {
    if (dashboard.id !== id) {
      dispatch(retrieve(id!))
    } else {
      setDensity(getDensity(dashboard.structure))
    }
    trackRecentDashboard(id!)
  }, [dashboard.id, id])

  const refresh = useCallback(() => dispatch(bumpRevision()), [dispatch])

  useEffect(() => {
    const interval = setInterval(refresh, 60_000)
    const onFocus = () => refresh()
    window.addEventListener("focus", onFocus)
    return () => { clearInterval(interval); window.removeEventListener("focus", onFocus) }
  }, [refresh])

  useEffect(() => {
    if (deletedCards.length === 0) return
    const timer = setTimeout(() => {
      dispatch(dashboards.actions.clear_deleted_cards())
    }, 8000)
    return () => clearTimeout(timer)
  }, [deletedCards.length, dispatch])

  if (dashboard.id !== id) {
    return (
      <main className="dashboard_container relative flex items-center justify-center h-screen">
        <div className="animate-pulse text-sm text-support-500">Loading…</div>
      </main>
    )
  }

  return (
    <main className="dashboard_container relative">
      <DashboardHeader setDensity={setDensity} />
      <MainGrid density={density}>
        {dashboard.structure.cards.map((item) => (
          <CardContainer
            key={item.id}
            columns={item.size.columns}
            rows={item.size.rows}
            id={item.id}
          >
            <CardContent type={item.type} id={item.id} />
          </CardContainer>
        ))}
      </MainGrid>
      {edit && <Aside />}
      {deletedCards.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3 px-4 py-2.5 rounded-lg bg-dark-800 border border-border-main shadow-xl shadow-black/40 animate-[selectEnter_120ms_ease-out]">
          <span className="text-sm text-support-200">
            Card deleted
          </span>
          <button
            onClick={() => dispatch(restore_card())}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md text-sm font-medium text-primary-400 hover:bg-primary-600/10 transition-colors"
          >
            <IconArrowBack size={14} />
            Undo
          </button>
        </div>
      )}
    </main>
  )
}
export default Dashboard
