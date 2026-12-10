"use client"

import { useMemo, useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { useTenant } from "@/contexts/tenant-context"
import { useTenantAppointments, useTenantEmployees, useTenantServices, useTenantServiceCategories } from "@/hooks/useTenantRecords"
import type { AppointmentRecord, ServiceRecord, AppointmentStatus } from "@/types/catalog"
import { NewAppointmentModal } from "@/components/agenda/new-appointment-modal"
import { CompleteAppointmentModal } from "@/components/agenda/complete-appointment-modal"
import { AppointmentActionsSheet } from "@/components/agenda/appointment-actions-sheet"
import { AgendaSidebar } from "@/components/agenda/agenda-sidebar"
import { AgendaHeader } from "@/components/agenda/agenda-header"
import { AgendaStatusBar } from "@/components/agenda/agenda-status-bar"
import { AgendaGrid } from "@/components/agenda/agenda-grid"
import { EmployeeCarousel } from "@/components/agenda/employee-carousel"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { AgendaFilters } from "@/types/agenda"
import { DEFAULT_FILTERS } from "@/types/agenda"
import { fromDatabaseString } from "@/lib/date-utils"

type AppointmentView = AppointmentRecord & {
    service?: ServiceRecord
    startDate: Date
    duration: number
    isBlocked?: boolean
}

export default function AgendaPage() {
    const searchParams = useSearchParams()
    const employeeFromUrl = searchParams.get('employee')
    const { currentTenant } = useTenant()

    // Estados
    const [currentDate, setCurrentDate] = useState<Date>(new Date())
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [filters, setFilters] = useState<AgendaFilters>(DEFAULT_FILTERS)
    const [searchQuery, setSearchQuery] = useState<string>('')
    const [isNewAppointmentModalOpen, setIsNewAppointmentModalOpen] = useState(false)
    const [selectedAppointment, setSelectedAppointment] = useState<AppointmentRecord | null>(null)
    const [showCompleteModal, setShowCompleteModal] = useState(false)
    const [appointmentToComplete, setAppointmentToComplete] = useState<AppointmentRecord | null>(null)
    const [showActionsSheet, setShowActionsSheet] = useState(false)
    const [sheetAppointment, setSheetAppointment] = useState<AppointmentView | null>(null)
    const [isMounted, setIsMounted] = useState(false)
    const [selectedMobileEmployee, setSelectedMobileEmployee] = useState<string | null>(null)
    const [isMobileView, setIsMobileView] = useState(false)
    const [closedDates, setClosedDates] = useState<Set<string>>(new Set())

    // Dados
    const { data: serviceRecords } = useTenantServices(currentTenant.id)
    const { data: employeeRecords } = useTenantEmployees(currentTenant.id)
    const { data: appointmentRecords, refetch: refetchAppointments } = useTenantAppointments(currentTenant.id)
    const { data: serviceCategoryRecords } = useTenantServiceCategories(currentTenant.id)

    // Mapa de serviços
    const serviceMap = useMemo(() => {
        const map = new Map<string, ServiceRecord>()
        serviceRecords.forEach(service => map.set(service.id, service))
        return map
    }, [serviceRecords])

    // Appointments enriquecidos com bloqueio por dia fechado
    const tenantAppointments = useMemo<AppointmentView[]>(() => (
        appointmentRecords.map((apt) => {
            const service = apt.serviceId ? serviceMap.get(apt.serviceId) : undefined
            const startDate = fromDatabaseString(apt.startAt)
            const duration = apt.durationMinutes ?? service?.durationMinutes ?? 60
            const year = startDate.getFullYear()
            const month = String(startDate.getMonth() + 1).padStart(2, '0')
            const day = String(startDate.getDate()).padStart(2, '0')
            const appointmentDate = `${year}-${month}-${day}`
            const isBlocked = closedDates.has(appointmentDate)
            return {
                ...apt,
                service,
                startDate,
                duration,
                isBlocked,
            }
        })
    ), [appointmentRecords, serviceMap, closedDates])

    // Categorias dos serviços (dados reais do banco)
    const serviceCategories = useMemo(() => {
        return serviceCategoryRecords.map(cat => ({
            id: cat.id,
            name: cat.name,
            shortCode: cat.shortCode || cat.name.substring(0, 3).toUpperCase()
        }))
    }, [serviceCategoryRecords])

    // Detectar mobile view
    useEffect(() => {
        const checkMobile = () => {
            setIsMobileView(window.innerWidth < 768)
        }
        checkMobile()
        window.addEventListener('resize', checkMobile)
        return () => window.removeEventListener('resize', checkMobile)
    }, [])

    // Buscar dias fechados
    useEffect(() => {
        if (isSupabaseConfigured) {
            const supabase = getSupabaseBrowserClient()
            if (!supabase) return

            supabase
                .from("daily_closings")
                .select("closing_date")
                .eq("tenant_id", currentTenant.id)
                .eq("status", "closed")
                .then(({ data }) => {
                    if (data) {
                        setClosedDates(new Set(data.map(c => c.closing_date)))
                    }
                })
        }
    }, [currentTenant.id])

    // Selecionar primeiro profissional em mobile
    useEffect(() => {
        if (isMobileView && employeeRecords.length > 0 && !selectedMobileEmployee) {
            setSelectedMobileEmployee(employeeRecords[0].id)
        }
    }, [isMobileView, employeeRecords, selectedMobileEmployee])

    // Carregar preferências do localStorage
    useEffect(() => {
        setIsMounted(true)
        const savedFilters = localStorage.getItem('agenda-filters')
        const savedSidebarOpen = localStorage.getItem('agenda-sidebar-open')

        if (savedFilters) {
            try {
                setFilters(JSON.parse(savedFilters))
            } catch (e) {
                console.error('Erro ao carregar filtros salvos:', e)
            }
        }

        // Sidebar fechada por padrão em mobile
        const isMobile = window.innerWidth < 768
        if (savedSidebarOpen !== null) {
            setSidebarOpen(isMobile ? false : savedSidebarOpen === 'true')
        } else {
            setSidebarOpen(!isMobile)
        }

        // Atualizar employee selecionado via URL
        if (employeeFromUrl) {
            setFilters(prev => ({
                ...prev,
                selectedEmployees: [employeeFromUrl],
            }))
            setSelectedMobileEmployee(employeeFromUrl)
        }
    }, [employeeFromUrl])

    // Salvar preferências no localStorage
    useEffect(() => {
        if (isMounted) {
            localStorage.setItem('agenda-filters', JSON.stringify(filters))
            localStorage.setItem('agenda-sidebar-open', sidebarOpen.toString())
        }
    }, [filters, sidebarOpen, isMounted])

    // Filtrar profissionais
    const filteredEmployees = useMemo(() => {
        // Em mobile, mostrar apenas o profissional selecionado no carrossel
        if (isMobileView && selectedMobileEmployee) {
            const employee = employeeRecords.find(e => e.id === selectedMobileEmployee)
            return employee ? [employee] : []
        }

        // Desktop: usar filtros normais
        if (filters.selectedEmployees.includes('all')) {
            return employeeRecords
        }
        return employeeRecords.filter(e => filters.selectedEmployees.includes(e.id))
    }, [employeeRecords, filters.selectedEmployees, isMobileView, selectedMobileEmployee])

    // Filtrar appointments
    const filteredAppointments = useMemo(() => {
        return tenantAppointments.filter(apt => {
            // Filtrar por profissional
            if (!filters.selectedEmployees.includes('all') &&
                !filters.selectedEmployees.includes(apt.employeeId ?? '')) {
                return false
            }

            // Filtrar por status
            if (filters.selectedStatuses.length > 0 &&
                !filters.selectedStatuses.includes(apt.status)) {
                return false
            }

            // Filtrar por categoria de serviço
            if (!filters.selectedServiceCategories.includes('all')) {
                const service = serviceMap.get(apt.serviceId ?? '')
                if (filters.selectedServiceCategories.length > 0 &&
                    !filters.selectedServiceCategories.includes(service?.categoryId ?? '')) {
                    return false
                }
            }

            // Filtrar ausências de profissional
            if (!filters.showAbsences && apt.status === 'staff_unavailable') {
                return false
            }

            // Filtrar por busca de cliente
            if (searchQuery.trim()) {
                const query = searchQuery.toLowerCase()
                const customerName = (apt.customerName || '').toLowerCase()
                if (!customerName.includes(query)) {
                    return false
                }
            }

            return true
        })
    }, [tenantAppointments, filters, serviceMap, searchQuery])

    // Appointments do dia atual (para contadores e totalizadores)
    const todayAppointments = useMemo(() => {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)

        return filteredAppointments.filter(apt => {
            const aptDate = new Date(apt.startDate)
            aptDate.setHours(0, 0, 0, 0)
            return aptDate.getTime() === today.getTime()
        })
    }, [filteredAppointments])

    // Contadores por status
    const statusCounts = useMemo(() => {
        const counts = {
            all: todayAppointments.length,
            pending: todayAppointments.filter(a => a.status === 'pending').length,
            confirmed: todayAppointments.filter(a => a.status === 'confirmed').length,
            in_progress: todayAppointments.filter(a => a.status === 'in_progress').length,
            completed: todayAppointments.filter(a => a.status === 'completed').length,
            cancelled: todayAppointments.filter(a => a.status === 'cancelled').length,
            no_show: todayAppointments.filter(a => a.status === 'no_show').length,
        }
        return counts
    }, [todayAppointments])

    // Totalizador de receita realizada (apenas appointments completed com finalPrice)
    const todayRevenue = useMemo(() => {
        return todayAppointments
            .filter(apt => apt.status === 'completed')
            .reduce((sum, apt) => sum + (apt.finalPrice || 0), 0)
    }, [todayAppointments])

    // Toggle para mostrar/ocultar cancelados
    const [showCancelled, setShowCancelled] = useState(true)

    // Filtro final aplicando toggle de cancelados
    const displayedAppointments = useMemo(() => {
        if (showCancelled) return filteredAppointments
        return filteredAppointments.filter(apt => apt.status !== 'cancelled')
    }, [filteredAppointments, showCancelled])

    // Atualizar status do appointment
    const updateAppointmentStatus = async (appointmentId: string, newStatus: string) => {
        if (isSupabaseConfigured) {
            const supabase = getSupabaseBrowserClient()
            if (!supabase) return

            const { error } = await supabase
                .from('appointments')
                .update({ status: newStatus })
                .eq('id', appointmentId)

            if (error) {
                console.error("[AgendaPage] Erro ao atualizar status do agendamento:", error.message)
                return
            }
        }
        refetchAppointments()
    }

    const handleAppointmentClick = (appointment: AppointmentView) => {
        setSheetAppointment(appointment)
        setShowActionsSheet(true)
    }

    const handleEditFromSheet = (appointment: AppointmentView) => {
        setSelectedAppointment(appointment)
        setIsNewAppointmentModalOpen(true)
    }

    const handleCompleteAppointment = (appointment: AppointmentView) => {
        setAppointmentToComplete(appointment)
        setShowCompleteModal(true)
    }

    const handleStatusFilterChange = (statuses: AppointmentStatus[]) => {
        setFilters(prev => ({
            ...prev,
            selectedStatuses: statuses
        }))
    }

    if (!isMounted) {
        return (
            <div className="h-screen w-full flex items-center justify-center text-muted-foreground">
                Carregando agenda...
            </div>
        )
    }

    return (
        <div className="-m-4 md:-m-6">
            {/* Modais */}
            <NewAppointmentModal
                isOpen={isNewAppointmentModalOpen}
                onClose={() => {
                    setIsNewAppointmentModalOpen(false)
                    setSelectedAppointment(null)
                }}
                onSuccess={() => {
                    setIsNewAppointmentModalOpen(false)
                    setSelectedAppointment(null)
                    refetchAppointments()
                }}
                tenantId={currentTenant.id}
                appointment={selectedAppointment}
            />
            <CompleteAppointmentModal
                open={showCompleteModal}
                onOpenChange={setShowCompleteModal}
                appointment={appointmentToComplete}
                onSuccess={() => {
                    setAppointmentToComplete(null)
                    refetchAppointments()
                }}
            />
            <AppointmentActionsSheet
                appointment={sheetAppointment}
                isOpen={showActionsSheet}
                onClose={() => {
                    setShowActionsSheet(false)
                    setSheetAppointment(null)
                }}
                onEdit={handleEditFromSheet}
                onStatusChange={updateAppointmentStatus}
                onComplete={handleCompleteAppointment}
            />

            {/* Layout Principal */}
            <div className="flex h-screen overflow-hidden">
                {/* Sidebar recolhível - Escondida em mobile */}
                <AgendaSidebar
                    isOpen={sidebarOpen && !isMobileView}
                    filters={filters}
                    onFiltersChange={setFilters}
                    employees={employeeRecords}
                    serviceCategories={serviceCategories}
                    onNewAppointment={() => {
                        setSelectedAppointment(null)
                        setIsNewAppointmentModalOpen(true)
                    }}
                    currentDate={currentDate}
                    onDateChange={setCurrentDate}
                />

                {/* Main content */}
                <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Carrossel de profissionais - Apenas mobile */}
                    {isMobileView && (
                        <EmployeeCarousel
                            employees={employeeRecords}
                            selectedEmployeeId={selectedMobileEmployee}
                            onSelectEmployee={setSelectedMobileEmployee}
                        />
                    )}

                    <AgendaHeader
                        currentDate={currentDate}
                        onDateChange={setCurrentDate}
                        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
                        onNewAppointment={() => {
                            setSelectedAppointment(null)
                            setIsNewAppointmentModalOpen(true)
                        }}
                        sidebarOpen={sidebarOpen}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        totalAppointments={tenantAppointments.length}
                        filteredCount={filteredAppointments.length}
                    />

                    <AgendaStatusBar
                        statusCounts={statusCounts}
                        todayRevenue={todayRevenue}
                        selectedStatuses={filters.selectedStatuses}
                        onStatusFilterChange={handleStatusFilterChange}
                        showCancelled={showCancelled}
                        onShowCancelledChange={setShowCancelled}
                    />

                    <AgendaGrid
                        employees={filteredEmployees}
                        appointments={displayedAppointments}
                        currentDate={currentDate}
                        gridSize={filters.gridSize}
                        searchQuery={searchQuery}
                        onAppointmentClick={handleAppointmentClick}
                        onUpdateStatus={updateAppointmentStatus}
                        onCompleteAppointment={handleCompleteAppointment}
                        isMobileView={isMobileView}
                    />
                </div>
            </div>
        </div>
    )
}
