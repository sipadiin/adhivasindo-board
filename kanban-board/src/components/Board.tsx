import { useState, useEffect, useMemo } from "react";
import {
    IonButton,
    IonToast,
    IonSearchbar,
    IonIcon,
    IonHeader,
    IonToolbar,
    IonPopover,
    IonList,
    IonItem,
    IonLabel,
    IonContent,
    IonCheckbox,
    IonDatetime,
    IonAvatar
} from "@ionic/react";
import {
    lockClosedOutline,
    chevronDownOutline,
    personAddOutline,
    filterOutline,
    shareOutline,
    copyOutline,
    mailOutline,
    documentTextOutline,
    downloadOutline,
    ellipsisVertical,
    calendarOutline,
    closeCircle,
    peopleOutline
} from 'ionicons/icons';
import {
    DndContext,
    rectIntersection,
    DragOverlay,
    PointerSensor,
    useSensor,
    useSensors
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";

import Column from "./Column";
import TaskModal from "./TaskModal";
import TaskCard from "./TaskCard";
import { tasks as initialTasks } from "../data/tasks";
import "./Board.css";

const parseDueDate = (dateStr: string): Date | null => {
    if (!dateStr || dateStr === "No Date" || dateStr === "-") return null;

    const fullMatch = dateStr.match(/^(\d{1,2})\s+(\w+),?\s+(\d{4})$/);
    if (fullMatch) {
        const parsed = new Date(`${fullMatch[2]} ${fullMatch[1]}, ${fullMatch[3]}`);
        if (!isNaN(parsed.getTime())) return parsed;
    }

    const shortMatch = dateStr.match(/^(\w+)\s+(\d{1,2})$/);
    if (shortMatch) {
        const currentYear = new Date().getFullYear();
        const parsed = new Date(`${shortMatch[1]} ${shortMatch[2]}, ${currentYear}`);
        if (!isNaN(parsed.getTime())) return parsed;
    }

    const fallback = new Date(dateStr);
    if (!isNaN(fallback.getTime())) return fallback;

    return null;
};

const getUniqueAssignees = (tasks: any[]): { avatar: string; label: string }[] => {
    const seen = new Set<string>();
    const result: { avatar: string; label: string }[] = [];

    tasks.forEach(task => {
        (task.assignees || []).forEach((a: any) => {
            const url = typeof a === 'string' ? a : a?.avatar;
            if (url && !seen.has(url)) {
                seen.add(url);
                const imgMatch = url.match(/img=(\d+)/);
                const label = imgMatch ? `User ${imgMatch[1]}` : `User`;
                result.push({ avatar: url, label });
            }
        });
    });

    return result;
};

const Board: React.FC = () => {

    const [activeTask, setActiveTask] = useState<any>(null);
    const [dragOriginColumn, setDragOriginColumn] = useState<string | null>(null);
    const [toastOpen, setToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastColor, setToastColor] = useState("success");
    const [selectedTask, setSelectedTask] = useState<any>(null);
    const [searchText, setSearchText] = useState("");
    const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
    const [moreMenuEvent, setMoreMenuEvent] = useState<MouseEvent | undefined>(undefined);
    const [moreMenuOpen, setMoreMenuOpen] = useState(false);

    const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);

    const [dueDateFrom, setDueDateFrom] = useState<string | null>(null);
    const [dueDateTo, setDueDateTo] = useState<string | null>(null);
    const [showDateFromPicker, setShowDateFromPicker] = useState(false);
    const [showDateToPicker, setShowDateToPicker] = useState(false);

    const labels = ["feature", "bug", "issue", "undefined"];

    const showToast = (message: string, color: string = "success") => {
        setToastMessage(message);
        setToastColor(color);
        setToastOpen(true);
    };


    const DATA_VERSION = "2";

    const [taskList, setTaskList] = useState<any[]>(() => {
        const savedVersion = localStorage.getItem("kanbanTasksVersion");
        const saved = localStorage.getItem("kanbanTasks");
        if (saved && savedVersion === DATA_VERSION) {
            return JSON.parse(saved);
        }

        localStorage.setItem("kanbanTasksVersion", DATA_VERSION);
        return initialTasks;
    });

    const columns = [
        { id: "todo", title: "To Do" },
        { id: "doing", title: "Doing" },
        { id: "review", title: "Review" },
        { id: "done", title: "Done" },
        { id: "rework", title: "Rework" },
    ];

    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

    useEffect(() => {
        localStorage.setItem("kanbanTasks", JSON.stringify(taskList));
    }, [taskList]);

    const allAssignees = useMemo(() => getUniqueAssignees(taskList), [taskList]);


    const handleAddNewTaskInColumn = (columnId: string) => {
        setSelectedTask({
            id: Date.now(),
            title: "",
            column: columnId,
            label: "feature",
            isNew: true,
            subtasks: [],
            assignees: [],
            attachments: []
        });
    };


    const handleDeleteColumn = (columnId: string) => {
        setTaskList(prev => prev.filter(t => t.column !== columnId));
    };


    const handleRenameColumn = (columnId: string) => {
        const newName = prompt("Enter new column name:");
        if (newName && newName.trim()) {
            console.log(`Rename column ${columnId} to ${newName}`);
        }
    };

    const activeFilterCount = selectedLabels.length + selectedAssignees.length + (dueDateFrom ? 1 : 0) + (dueDateTo ? 1 : 0);


    const filteredTasks = taskList.filter(t => {
        const searchLower = searchText.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(searchLower);
        const matchesAssigneeSearch = (t.assignees || []).some((a: any) => {
            const url = typeof a === 'string' ? a : a?.avatar || '';
            const imgMatch = url.match(/img=(\d+)/);
            const userLabel = imgMatch ? `user ${imgMatch[1]}` : '';
            return userLabel.includes(searchLower) || url.toLowerCase().includes(searchLower);
        });
        const matchesDueDateSearch = (t.dueDate || '').toLowerCase().includes(searchLower);
        const matchesSearch = !searchText || matchesTitle || matchesAssigneeSearch || matchesDueDateSearch;

        const matchesLabel = selectedLabels.length === 0 || selectedLabels.includes(t.label.toLowerCase());

        const matchesAssignee = selectedAssignees.length === 0 || (t.assignees || []).some((a: any) => {
            const url = typeof a === 'string' ? a : a?.avatar;
            return selectedAssignees.includes(url);
        });

        let matchesDueDate = true;
        if (dueDateFrom || dueDateTo) {
            const taskDate = parseDueDate(t.dueDate);
            if (!taskDate) {
                matchesDueDate = false;
            } else {
                if (dueDateFrom) {
                    const from = new Date(dueDateFrom);
                    from.setHours(0, 0, 0, 0);
                    if (taskDate < from) matchesDueDate = false;
                }
                if (dueDateTo) {
                    const to = new Date(dueDateTo);
                    to.setHours(23, 59, 59, 999);
                    if (taskDate > to) matchesDueDate = false;
                }
            }
        }

        return matchesSearch && matchesLabel && matchesAssignee && matchesDueDate;
    });

    const toggleLabelFilter = (label: string) => {
        setSelectedLabels(prev =>
            prev.includes(label)
                ? prev.filter(l => l !== label)
                : [...prev, label]
        );
    };

    const toggleAssigneeFilter = (avatarUrl: string) => {
        setSelectedAssignees(prev =>
            prev.includes(avatarUrl)
                ? prev.filter(a => a !== avatarUrl)
                : [...prev, avatarUrl]
        );
    };

    const clearAllFilters = () => {
        setSelectedLabels([]);
        setSelectedAssignees([]);
        setDueDateFrom(null);
        setDueDateTo(null);
    };

    const formatFilterDate = (isoStr: string | null): string => {
        if (!isoStr) return "Any";
        const d = new Date(isoStr);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };


    const handleSaveTask = (taskData: any) => {
        if (selectedTask?.isNew) {
            setTaskList(prev => [...prev, taskData]);
        } else {
            setTaskList(prev => prev.map(t => t.id === taskData.id ? taskData : t));
        }
        showToast(selectedTask?.isNew ? "✓ Task created" : "✓ Task updated", selectedTask?.isNew ? "success" : "primary");
        setSelectedTask(null);
    };

    const deleteTask = (id: any) => {
        setTaskList(prev => prev.filter(t => t.id !== id));
        setSelectedTask(null);
        showToast("🗑 Task deleted", "danger");
    };


    const handleDragStart = (event: any) => {
        const task = taskList.find(t => t.id === event.active.id);
        setActiveTask(task);
        setDragOriginColumn(task?.column ?? null);
    };
    const handleDragOver = (event: any) => {
        const { active, over } = event;
        if (!over) return;
        const activeId = active.id;
        const overId = over.id;
        const activeTaskObj = taskList.find(t => t.id === activeId);
        const isOverAColumn = columns.some(col => col.id === overId);

        if (isOverAColumn && activeTaskObj.column !== overId) {
            setTaskList(prev => prev.map(t => t.id === activeId ? { ...t, column: overId } : t));
        } else {
            const overTaskObj = taskList.find(t => t.id === overId);
            if (overTaskObj && activeTaskObj.column !== overTaskObj.column) {
                setTaskList(prev => prev.map(t => t.id === activeId ? { ...t, column: overTaskObj.column } : t));
            }
        }
    };
    const handleDragEnd = (event: any) => {
        const { active, over } = event;
        if (over) {
            const movedTask = taskList.find(t => t.id === active.id);
            const finalColumn = movedTask?.column;
            if (finalColumn && dragOriginColumn && finalColumn !== dragOriginColumn) {
                const targetCol = columns.find(col => col.id === finalColumn);
                if (targetCol) showToast(`↗ Moved to ${targetCol.title}`, "tertiary");
            }
            if (active.id !== over.id) {
                const oldIndex = taskList.findIndex(t => t.id === active.id);
                const newIndex = taskList.findIndex(t => t.id === over.id);
                setTaskList(prev => arrayMove(prev, oldIndex, newIndex));
            }
        }
        setActiveTask(null);
        setDragOriginColumn(null);
    };

    return (
        <>
            <IonHeader className="ion-no-border">
                <IonToolbar className="board-toolbar">
                    <div className="navbar-custom">

                        <div className="project-selector">
                            <IonIcon icon={lockClosedOutline} className="lock-icon" />
                            <span className="project-name">Adhivasindo</span>
                            <IonIcon icon={chevronDownOutline} className="chevron-icon" />
                        </div>

                        <div className="nav-central-group nav-desktop-only">
                            <div className="avatar-stack">
                                <img src="https://i.pravatar.cc/100?img=1" alt="u1" />
                                <img src="https://i.pravatar.cc/100?img=2" alt="u2" />
                                <img src="https://i.pravatar.cc/100?img=3" alt="u3" />
                                <img src="https://i.pravatar.cc/100?img=4" alt="u4" />
                                <div className="avatar-more">+3</div>
                            </div>

                            <IonButton fill="clear" id="invite-trigger" className="nav-action-btn">
                                <IonIcon icon={personAddOutline} slot="start" />
                                Invite
                            </IonButton>
                        </div>

                        <div className="nav-right-tools">
                            <IonButton fill="clear" id="filter-trigger" className="nav-action-btn nav-desktop-only">
                                <IonIcon icon={filterOutline} slot="start" />
                                Filter
                                {activeFilterCount > 0 && ` (${activeFilterCount})`}
                            </IonButton>

                            <IonButton fill="clear" id="share-trigger" className="nav-action-btn nav-desktop-only">
                                <IonIcon icon={shareOutline} slot="start" />
                                Export/Import
                            </IonButton>

                            <div className="search-wrapper">
                                <IonSearchbar
                                    value={searchText}
                                    onIonInput={(e) => setSearchText(e.detail.value!)}
                                    placeholder="Search task, user, date..."
                                    className="board-searchbar"
                                />
                            </div>

                            <IonButton
                                fill="clear"
                                className="nav-action-btn nav-mobile-only"
                                onClick={(e) => { setMoreMenuEvent(e.nativeEvent); setMoreMenuOpen(true); }}
                            >
                                <IonIcon icon={ellipsisVertical} />
                                {activeFilterCount > 0 && <span className="more-badge">{activeFilterCount}</span>}
                            </IonButton>
                        </div>
                    </div>
                </IonToolbar>
            </IonHeader>

            <IonPopover trigger="invite-trigger" dismissOnSelect={true}>
                <IonList>
                    <IonItem button onClick={() => { }}>
                        <IonIcon icon={mailOutline} slot="start" />
                        <IonLabel>Invite by Email</IonLabel>
                    </IonItem>
                    <IonItem button onClick={() => { }}>
                        <IonIcon icon={copyOutline} slot="start" />
                        <IonLabel>Copy Link</IonLabel>
                    </IonItem>
                </IonList>
            </IonPopover>

            <IonPopover trigger="filter-trigger" className="filter-popover enhanced-filter-popover">
                <IonContent>
                    <IonList lines="none">
                        <div className="filter-section-header">
                            <IonIcon icon={filterOutline} />
                            <span>Filter by Category</span>
                        </div>
                        {labels.map(label => (
                            <IonItem key={label}>
                                <IonCheckbox
                                    slot="start"
                                    checked={selectedLabels.includes(label)}
                                    onIonChange={() => toggleLabelFilter(label)}
                                />
                                <IonLabel>{label.charAt(0).toUpperCase() + label.slice(1)}</IonLabel>
                            </IonItem>
                        ))}

                        <div className="filter-section-header" style={{ marginTop: '8px' }}>
                            <IonIcon icon={peopleOutline} />
                            <span>Filter by Assignee</span>
                        </div>
                        <div className="assignee-filter-grid">
                            {allAssignees.map((assignee) => (
                                <div
                                    key={assignee.avatar}
                                    className={`assignee-filter-chip ${selectedAssignees.includes(assignee.avatar) ? 'selected' : ''}`}
                                    onClick={() => toggleAssigneeFilter(assignee.avatar)}
                                >
                                    <IonAvatar className="filter-avatar">
                                        <img src={assignee.avatar} alt={assignee.label} />
                                    </IonAvatar>
                                    <span className="filter-avatar-label">{assignee.label}</span>
                                </div>
                            ))}
                        </div>

                        <div className="filter-section-header" style={{ marginTop: '8px' }}>
                            <IonIcon icon={calendarOutline} />
                            <span>Filter by Due Date</span>
                        </div>
                        <div className="date-filter-row">
                            <div className="date-filter-field" onClick={() => setShowDateFromPicker(true)}>
                                <span className="date-filter-label">From</span>
                                <span className="date-filter-value">{formatFilterDate(dueDateFrom)}</span>
                                {dueDateFrom && (
                                    <IonIcon
                                        icon={closeCircle}
                                        className="date-clear-icon"
                                        onClick={(e) => { e.stopPropagation(); setDueDateFrom(null); }}
                                    />
                                )}
                            </div>
                            <div className="date-filter-field" onClick={() => setShowDateToPicker(true)}>
                                <span className="date-filter-label">To</span>
                                <span className="date-filter-value">{formatFilterDate(dueDateTo)}</span>
                                {dueDateTo && (
                                    <IonIcon
                                        icon={closeCircle}
                                        className="date-clear-icon"
                                        onClick={(e) => { e.stopPropagation(); setDueDateTo(null); }}
                                    />
                                )}
                            </div>
                        </div>

                        {activeFilterCount > 0 && (
                            <IonButton fill="clear" size="small" color="danger" onClick={clearAllFilters} style={{ width: '100%', marginTop: '8px' }}>
                                Clear All Filters ({activeFilterCount})
                            </IonButton>
                        )}
                    </IonList>
                </IonContent>
            </IonPopover>

            <IonPopover isOpen={showDateFromPicker} onDidDismiss={() => setShowDateFromPicker(false)} className="calendar-popover-modal">
                <IonDatetime
                    presentation="date"
                    size="cover"
                    value={dueDateFrom || undefined}
                    onIonChange={(e) => {
                        setDueDateFrom(e.detail.value as string);
                        setShowDateFromPicker(false);
                    }}
                    showDefaultButtons={true}
                />
            </IonPopover>

            <IonPopover isOpen={showDateToPicker} onDidDismiss={() => setShowDateToPicker(false)} className="calendar-popover-modal">
                <IonDatetime
                    presentation="date"
                    size="cover"
                    value={dueDateTo || undefined}
                    onIonChange={(e) => {
                        setDueDateTo(e.detail.value as string);
                        setShowDateToPicker(false);
                    }}
                    showDefaultButtons={true}
                />
            </IonPopover>

            <IonPopover trigger="share-trigger" dismissOnSelect={true}>
                <IonList>
                    <IonItem button>
                        <IonIcon icon={documentTextOutline} slot="start" />
                        <IonLabel>Import from XLSX</IonLabel>
                    </IonItem>
                    <IonItem button>
                        <IonIcon icon={downloadOutline} slot="start" />
                        <IonLabel>Export to XLSX</IonLabel>
                    </IonItem>
                </IonList>
            </IonPopover>

            <IonPopover
                event={moreMenuEvent}
                isOpen={moreMenuOpen}
                onDidDismiss={() => setMoreMenuOpen(false)}
                className="more-menu-popover"
            >
                <IonContent>
                    <IonList lines="none">
                        <div style={{ padding: '10px 16px 6px', fontWeight: '700', fontSize: '13px', color: '#64748b' }}>
                            Actions
                        </div>
                        <IonItem button onClick={() => { setMoreMenuOpen(false); document.getElementById('invite-trigger')?.click(); }}>
                            <IonIcon icon={personAddOutline} slot="start" />
                            <IonLabel>Invite</IonLabel>
                        </IonItem>
                        <IonItem button onClick={() => { setMoreMenuOpen(false); document.getElementById('filter-trigger')?.click(); }}>
                            <IonIcon icon={filterOutline} slot="start" />
                            <IonLabel>Filter {activeFilterCount > 0 && `(${activeFilterCount})`}</IonLabel>
                        </IonItem>
                        <IonItem button onClick={() => { setMoreMenuOpen(false); document.getElementById('share-trigger')?.click(); }}>
                            <IonIcon icon={shareOutline} slot="start" />
                            <IonLabel>Export / Import</IonLabel>
                        </IonItem>
                    </IonList>
                </IonContent>
            </IonPopover>

            <IonContent>
                {activeFilterCount > 0 && (
                    <div className="active-filters-bar">
                        {selectedLabels.map(label => (
                            <div key={`label-${label}`} className="active-filter-chip label-chip">
                                <span>{label.charAt(0).toUpperCase() + label.slice(1)}</span>
                                <IonIcon icon={closeCircle} onClick={() => toggleLabelFilter(label)} />
                            </div>
                        ))}
                        {selectedAssignees.map(avatar => {
                            const match = avatar.match(/img=(\d+)/);
                            const userLabel = match ? `User ${match[1]}` : 'User';
                            return (
                                <div key={`assignee-${avatar}`} className="active-filter-chip assignee-chip">
                                    <img src={avatar} alt="" className="chip-avatar" />
                                    <span>{userLabel}</span>
                                    <IonIcon icon={closeCircle} onClick={() => toggleAssigneeFilter(avatar)} />
                                </div>
                            );
                        })}
                        {dueDateFrom && (
                            <div className="active-filter-chip date-chip">
                                <span>From: {formatFilterDate(dueDateFrom)}</span>
                                <IonIcon icon={closeCircle} onClick={() => setDueDateFrom(null)} />
                            </div>
                        )}
                        {dueDateTo && (
                            <div className="active-filter-chip date-chip">
                                <span>To: {formatFilterDate(dueDateTo)}</span>
                                <IonIcon icon={closeCircle} onClick={() => setDueDateTo(null)} />
                            </div>
                        )}
                        <div className="active-filter-chip clear-all-chip" onClick={clearAllFilters}>
                            <span>Clear all</span>
                        </div>
                    </div>
                )}

                <DndContext
                    sensors={sensors}
                    collisionDetection={rectIntersection}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragEnd={handleDragEnd}
                >
                    <div className="board">
                        {columns.map(col => (
                            <Column
                                key={col.id}
                                id={col.id}
                                title={col.title}
                                tasks={filteredTasks.filter(t => t.column === col.id)}
                                onTaskClick={setSelectedTask}
                                onAddTask={handleAddNewTaskInColumn}
                                onDeleteColumn={handleDeleteColumn}
                                onRenameColumn={handleRenameColumn}
                            />
                        ))}
                    </div>

                    <DragOverlay>
                        {activeTask ? <TaskCard task={activeTask} /> : null}
                    </DragOverlay>
                </DndContext>
            </IonContent>

            <TaskModal
                task={selectedTask}
                onClose={() => setSelectedTask(null)}
                onDelete={deleteTask}
                onSave={handleSaveTask}
            />

            <IonToast
                isOpen={toastOpen}
                message={toastMessage}
                duration={2000}
                color={toastColor}
                position="bottom"
                onDidDismiss={() => setToastOpen(false)}
            />
        </>
    );
}

export default Board;