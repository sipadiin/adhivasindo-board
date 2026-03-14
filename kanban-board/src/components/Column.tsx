import { useState } from "react";
import {
    IonIcon,
    IonButton,
    IonPopover,
    IonList,
    IonItem,
    IonLabel
} from "@ionic/react";
import {
    addOutline,
    ellipsisVertical,
    chevronBackOutline,
    chevronForwardOutline,
    trashOutline,
    pencilOutline
} from "ionicons/icons";
import TaskCard from "./TaskCard";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import "./Column.css";

interface Props {
    id: string;
    title: string;
    tasks: any[];
    onTaskClick: (task: any) => void;
    onAddTask: (columnId: string) => void;
    onDeleteColumn: (id: string) => void;
    onRenameColumn: (id: string) => void;
}

const Column: React.FC<Props> = ({ id, title, tasks, onTaskClick, onAddTask, onDeleteColumn, onRenameColumn }) => {
    const { setNodeRef } = useDroppable({ id });
    const [isShrink, setIsShrink] = useState(false);
    const [popoverEvent, setPopoverEvent] = useState<MouseEvent | undefined>(undefined);
    const [popoverOpen, setPopoverOpen] = useState(false);

    const openKebab = (e: React.MouseEvent) => {
        e.stopPropagation();
        setPopoverEvent(e.nativeEvent);
        setPopoverOpen(true);
    };

    return (
        <div className={`column ${isShrink ? 'column-shrink' : ''}`} ref={setNodeRef}>
            <div className="column-header">
                {!isShrink ? (
                    <>
                        <div className="header-left">
                            <span className="column-title">{title}</span>
                            <span className="task-count">{tasks.length}</span>
                        </div>

                        <div className="header-actions">
                            
                            <IonButton
                                fill="clear"
                                color="dark"
                                className="btn-small"
                                onClick={() => onAddTask(id)}
                            >
                                <IonIcon icon={addOutline} />
                            </IonButton>

                            
                            <IonButton
                                fill="clear"
                                color="dark"
                                className="btn-small"
                                onClick={openKebab}
                            >
                                <IonIcon icon={ellipsisVertical} />
                            </IonButton>

                            
                            <IonButton
                                fill="clear"
                                color="dark"
                                className="btn-small"
                                onClick={() => setIsShrink(true)}
                            >
                                <IonIcon icon={chevronBackOutline} />
                            </IonButton>
                        </div>
                    </>
                ) : (
                    
                    <div className="shrink-expand-btn" onClick={() => setIsShrink(false)}>
                        <IonIcon icon={chevronForwardOutline} />
                    </div>
                )}
            </div>

            
            {isShrink && (
                <div className="collapsed-indicator">
                    <div className="task-count-dot">{tasks.length}</div>
                </div>
            )}

            
            <IonPopover
                event={popoverEvent}
                isOpen={popoverOpen}
                onDidDismiss={() => setPopoverOpen(false)}
                dismissOnSelect={true}
            >
                <IonList lines="none">
                    <IonItem
                        button
                        onClick={() => {
                            onRenameColumn(id);
                            setPopoverOpen(false);
                        }}
                    >
                        <IonIcon icon={pencilOutline} slot="start" color="medium" />
                        <IonLabel>Rename</IonLabel>
                    </IonItem>
                    <IonItem
                        button
                        onClick={() => {
                            onDeleteColumn(id);
                            setPopoverOpen(false);
                        }}
                    >
                        <IonIcon icon={trashOutline} slot="start" color="danger" />
                        <IonLabel color="danger">Delete</IonLabel>
                    </IonItem>
                </IonList>
            </IonPopover>

            
            {!isShrink && (
                <>
                    <div className="column-tasks">
                        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                            {tasks.map(task => (
                                <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
                            ))}
                        </SortableContext>
                    </div>

                </>
            )}
        </div>
    );
};

export default Column;
