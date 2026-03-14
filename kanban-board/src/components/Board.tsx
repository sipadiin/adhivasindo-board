import { useState, useEffect } from "react";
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
    IonCheckbox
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
    ellipsisVertical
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

    
    const filteredTasks = taskList.filter(t => {
        const matchesSearch = t.title.toLowerCase().includes(searchText.toLowerCase());
        const matchesLabel = selectedLabels.length === 0 || selectedLabels.includes(t.label.toLowerCase());
        return matchesSearch && matchesLabel;
    });

    const toggleLabelFilter = (label: string) => {
        setSelectedLabels(prev =>
            prev.includes(label)
                ? prev.filter(l => l !== label)
                : [...prev, label]
        );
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
                                {selectedLabels.length > 0 && ` (${selectedLabels.length})`}
                            </IonButton>

                            <IonButton fill="clear" id="share-trigger" className="nav-action-btn nav-desktop-only">
                                <IonIcon icon={shareOutline} slot="start" />
                                Export/Import
                            </IonButton>

                            <div className="search-wrapper">
                                <IonSearchbar
                                    value={searchText}
                                    onIonInput={(e) => setSearchText(e.detail.value!)}
                                    placeholder="Search..."
                                    className="board-searchbar"
                                />
                            </div>

                            <IonButton
                                fill="clear"
                                className="nav-action-btn nav-mobile-only"
                                onClick={(e) => { setMoreMenuEvent(e.nativeEvent); setMoreMenuOpen(true); }}
                            >
                                <IonIcon icon={ellipsisVertical} />
                                {selectedLabels.length > 0 && <span className="more-badge">{selectedLabels.length}</span>}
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

            <IonPopover trigger="filter-trigger" className="filter-popover">
                <IonContent>
                    <IonList lines="none">
                        <div style={{ padding: '12px 16px', fontWeight: 'bold', borderBottom: '1px solid #eee' }}>
                            Filter by Category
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
                        {selectedLabels.length > 0 && (
                            <IonButton fill="clear" size="small" color="danger" onClick={() => setSelectedLabels([])} style={{ width: '100%' }}>
                                Clear Filters
                            </IonButton>
                        )}
                    </IonList>
                </IonContent>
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
                            <IonLabel>Filter {selectedLabels.length > 0 && `(${selectedLabels.length})`}</IonLabel>
                        </IonItem>
                        <IonItem button onClick={() => { setMoreMenuOpen(false); document.getElementById('share-trigger')?.click(); }}>
                            <IonIcon icon={shareOutline} slot="start" />
                            <IonLabel>Export / Import</IonLabel>
                        </IonItem>
                    </IonList>
                </IonContent>
            </IonPopover>

            <IonContent>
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
