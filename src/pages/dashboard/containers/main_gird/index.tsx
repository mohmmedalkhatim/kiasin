import { ReactElement, ReactNode } from "react"
import type { DashboardDensity } from "../../../../contexts/dashboard"
import "./index.css"

type MainGridProps = {
    children?: ReactNode | ReactElement | ReactElement[];
    density: DashboardDensity;
}

function MainGrid({ children, density }: MainGridProps) {
    const densityClass = density !== 'default' ? ` density-${density}` : ''
    return (
        <div className={"main_grid_container grid_animation" + densityClass}>
            {children}
        </div>
    )
}
export default MainGrid
