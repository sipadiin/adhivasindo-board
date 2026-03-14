import {
    IonModal,
    IonHeader,
    IonToolbar,
    IonContent,
    IonButton,
    IonRow,
    IonCol,
    IonIcon,
    IonAvatar,
    IonTextarea,
    IonCheckbox,
    IonButtons,
    IonList,
    IonSelect,
    IonSelectOption,
    IonDatetime,
    IonFooter,
    IonInput,
    IonItem
} from "@ionic/react";
import { useState, useEffect, useRef } from "react";
import { format } from 'date-fns';
import {
    checkmarkCircleOutline,
    checkmarkCircle,
    pencilOutline,
    addOutline,
    trashOutline,
    calendarClearOutline,
    closeOutline,
    attachOutline,
    imageOutline
} from 'ionicons/icons';
import "./TaskModal.css";

interface Assignee {
    avatar: string;
}

interface Props {
    task: any;
    onClose: () => void;
    onDelete: (id: number) => void;
    onSave: (task: any) => void;
}

const normalizeAssignees = (raw: any[]): Assignee[] => {
    if (!raw || !Array.isArray(raw)) return [];
    return raw.map(item => {
        if (typeof item === 'string') return { avatar: item };
        if (item && typeof item === 'object' && item.avatar) return { avatar: item.avatar };
        return null;
    }).filter(Boolean) as Assignee[];
};

const TaskModal: React.FC<Props> = ({ task, onClose, onDelete, onSave }) => {
    
    const [title, setTitle] = useState("");
    const [label, setLabel] = useState("feature");
    const [dueDate, setDueDate] = useState("No Date");
    const [description, setDescription] = useState("");
    const [column, setColumn] = useState("todo");
    const [isComplete, setIsComplete] = useState(false);
    const [coverImage, setCoverImage] = useState<string | null>(null);
    const [showCalendar, setShowCalendar] = useState(false);

    
    const [subtasks, setSubtasks] = useState<{ id: number; text: string; done: boolean }[]>([]);
    
    const [assignees, setAssignees] = useState<Assignee[]>([]);

    const coverInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const labels = ["feature", "bug", "issue", "undefined"];

    useEffect(() => {
        if (task) {
            setTitle(task.title || "");
            setLabel(task.label || "feature");
            setDueDate(task.isNew ? "No Date" : (task.dueDate || "No Date"));
            setDescription(task.description || "");
            setColumn(task.column || "todo");
            setCoverImage(task.cover || null);
            setIsComplete(task.status === 'done');
            setSubtasks(task.subtasks || []);

            
            const normalized = normalizeAssignees(task.assignees);
            setAssignees(
                normalized.length > 0
                    ? normalized
                    : [{ avatar: "https://i.pravatar.cc/30?img=1" }]
            );
        }
    }, [task]);

    
    const handleSave = () => {
        if (!title.trim()) {
            alert("Enter task name");
            return;
        }

        const taskData = {
            ...task,
            id: task.id || `task-${Date.now()}`,
            title: title,
            label: label,
            dueDate: dueDate,
            description: description,
            column: isComplete ? "done" : column,
            cover: coverImage,
            subtasks: subtasks,
            
            assignees: assignees,
            progress: subtasks.length > 0
                ? `${subtasks.filter(s => s.done).length}/${subtasks.length}`
                : "0/0",
            status: isComplete ? "done" : column,
            isNew: false
        };

        onSave(taskData);
    };

    const addAssignee = () => {
        const randomId = Math.floor(Math.random() * 70);
        setAssignees([...assignees, { avatar: `https://i.pravatar.cc/30?img=${randomId}` }]);
    };

    const removeAssignee = (index: number) => {
        setAssignees(assignees.filter((_, i) => i !== index));
    };

    const handleCoverUpload = (e: any) => {
        const file = e.target.files[0];
        if (file) setCoverImage(URL.createObjectURL(file));
    };

    const addSubtask = () => {
        const newSub = { id: Date.now(), text: "", done: false };
        setSubtasks([...subtasks, newSub]);
    };

    const updateSubtaskText = (id: number, text: string) => {
        setSubtasks(subtasks.map(s => s.id === id ? { ...s, text } : s));
    };

    const toggleSubtask = (id: number) => {
        setSubtasks(subtasks.map(s => s.id === id ? { ...s, done: !s.done } : s));
    };

    const removeSubtask = (id: number) => {
        setSubtasks(subtasks.filter(s => s.id !== id));
    };

    const calculateProgress = () => {
        if (subtasks.length === 0) return 0;
        const done = subtasks.filter(s => s.done).length;
        return Math.round((done / subtasks.length) * 100);
    };

    const handleDateChange = (e: any) => {
        const selectedDate = e.detail.value;
        if (selectedDate) {
            setDueDate(format(new Date(selectedDate), 'dd MMM, yyyy'));
        }
    };

    if (!task) return null;

    return (
        <IonModal isOpen={true} onDidDismiss={onClose} className="custom-task-modal">
            <IonHeader className="ion-no-border">
                <IonToolbar>
                    <IonButtons slot="start">
                        <IonButton
                            color={isComplete ? "success" : "medium"}
                            fill="clear"
                            onClick={() => setIsComplete(!isComplete)}
                        >
                            <IonIcon icon={isComplete ? checkmarkCircle : checkmarkCircleOutline} slot="start" />
                            {isComplete ? "Completed" : "Mark Complete"}
                        </IonButton>
                    </IonButtons>
                    <IonButtons slot="end">
                        <IonButton onClick={onClose} color="medium">
                            <IonIcon icon={closeOutline} />
                        </IonButton>
                    </IonButtons>
                </IonToolbar>
            </IonHeader>

            <IonContent className="ion-padding modal-content-main">
                <div className="modal-scroll-container">
                    <input type="file" ref={coverInputRef} style={{ display: 'none' }} onChange={handleCoverUpload} accept="image/*" />
                    {coverImage ? (
                        <div className="cover-image-container">
                            <img src={coverImage} alt="cover" />
                            <IonButton size="small" color="danger" className="remove-cover-btn" onClick={() => setCoverImage(null)}>
                                <IonIcon icon={trashOutline} />
                            </IonButton>
                        </div>
                    ) : (
                        <div className="modal-cover-upload-clean" onClick={() => coverInputRef.current?.click()}>
                            <IonIcon icon={imageOutline} />
                            <span>Add Cover Image</span>
                        </div>
                    )}

                    <div className="input-group title-input-wrapper">
                        <input
                            className="title-input"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="Task Name"
                            style={{ textDecoration: isComplete ? 'line-through' : 'none' }}
                        />
                        <IonIcon icon={pencilOutline} className="edit-icon" />
                    </div>

                    <IonRow>
                        <IonCol size="6">
                            <div className="label-text-custom">Assignee</div>
                            <div className="assignee-row-clean">
                                {assignees.map((assignee, i) => (
                                    <div key={i} className="avatar-wrapper-hover" onClick={() => removeAssignee(i)}>
                                        <IonAvatar className="small-avatar-fixed">
                                            <img
                                                src={assignee.avatar}
                                                alt="avatar"
                                                onError={(e: any) => {
                                                    e.target.src = `https://ui-avatars.com/api/?name=User&size=30&background=e2e8f0&color=94a3b8`;
                                                }}
                                            />
                                        </IonAvatar>
                                        <div className="avatar-delete-overlay"><IonIcon icon={closeOutline} /></div>
                                    </div>
                                ))}
                                <div className="add-assignee-btn-clean" onClick={addAssignee}>
                                    <IonIcon icon={addOutline} />
                                </div>
                            </div>
                        </IonCol>

                        <IonCol size="6">
                            <div className="label-text-custom">Due Date</div>
                            <div className="minimalist-date-picker" onClick={() => setShowCalendar(true)}>
                                <span>{dueDate}</span>
                                <IonIcon icon={calendarClearOutline} />
                            </div>
                            <IonModal isOpen={showCalendar} onDidDismiss={() => setShowCalendar(false)} className="calendar-popover-modal">
                                <IonDatetime
                                    presentation="date"
                                    size="cover"
                                    onIonChange={(e) => { handleDateChange(e); setShowCalendar(false); }}
                                    showDefaultButtons={true}
                                />
                            </IonModal>
                        </IonCol>
                    </IonRow>

                    <IonRow>
                        <IonCol size="6">
                            <div className="label-text-custom">Board</div>
                            <IonSelect value="northern" interface="popover" className="minimal-select">
                                <IonSelectOption value="northern">Northern Light</IonSelectOption>
                            </IonSelect>
                        </IonCol>
                        <IonCol size="6">
                            <div className="label-text-custom">Column</div>
                            <IonSelect value={column} onIonChange={e => setColumn(e.detail.value)} className="minimal-select">
                                <IonSelectOption value="todo">To Do</IonSelectOption>
                                <IonSelectOption value="doing">Doing</IonSelectOption>
                                <IonSelectOption value="review">Review</IonSelectOption>
                                <IonSelectOption value="done">Done</IonSelectOption>
                                <IonSelectOption value="rework">Rework</IonSelectOption>
                            </IonSelect>
                        </IonCol>
                    </IonRow>

                    <IonRow>
                        <IonCol size="6">
                            <div className="label-text-custom">Label</div>
                            <IonSelect value={label} onIonChange={e => setLabel(e.detail.value)} className="minimal-select">
                                {labels.map(l => <IonSelectOption key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</IonSelectOption>)}
                            </IonSelect>
                        </IonCol>
                        <IonCol size="6">
                            <div className="label-text-custom">Priority</div>
                            <IonSelect value="medium" className="minimal-select">
                                <IonSelectOption value="low">Low</IonSelectOption>
                                <IonSelectOption value="medium">Medium</IonSelectOption>
                                <IonSelectOption value="high">High</IonSelectOption>
                            </IonSelect>
                        </IonCol>
                    </IonRow>

                    <div className="section-title-custom">Description</div>
                    <IonTextarea
                        className="minimal-textarea"
                        placeholder="Detailed description..."
                        value={description}
                        onIonChange={e => setDescription(e.detail.value!)}
                        rows={4}
                    />

                    <div className="section-title-custom">Attachments</div>
                    <input type="file" ref={fileInputRef} style={{ display: 'none' }} />
                    <div className="attachment-upload-box" onClick={() => fileInputRef.current?.click()}>
                        <IonIcon icon={attachOutline} />
                        <span>Add Attachments</span>
                    </div>

                    <div className="section-title-custom">Check List</div>
                    <div className="checklist-wrapper-clean">
                        <div className="checklist-progress-bar-row">
                            <div className="pb-bg"><div className="pb-fill" style={{ width: `${calculateProgress()}%` }}></div></div>
                            <span className="pb-percent">{calculateProgress()}%</span>
                        </div>
                        <IonList lines="none">
                            {subtasks.map(sub => (
                                <IonItem key={sub.id} className="checklist-item-clean">
                                    <IonCheckbox slot="start" checked={sub.done} onIonChange={() => toggleSubtask(sub.id)} />
                                    <IonInput
                                        value={sub.text}
                                        onIonChange={e => updateSubtaskText(sub.id, e.detail.value!)}
                                        placeholder="Subtask name"
                                        style={{ textDecoration: sub.done ? 'line-through' : 'none' }}
                                    />
                                    <IonButton fill="clear" color="danger" onClick={() => removeSubtask(sub.id)}>
                                        <IonIcon icon={trashOutline} />
                                    </IonButton>
                                </IonItem>
                            ))}
                        </IonList>
                        <IonButton fill="clear" size="small" onClick={addSubtask}>
                            <IonIcon icon={addOutline} slot="start" /> Add subtask
                        </IonButton>
                    </div>
                </div>
            </IonContent>

            <IonFooter className="ion-no-border">
                <div className="modal-fixed-footer">
                    <IonButton color="medium" fill="clear" onClick={onClose} style={{ flex: 1 }}>
                        Discard
                    </IonButton>
                    {!task.isNew && (
                        <IonButton color="danger" fill="outline" onClick={() => onDelete(task.id)} style={{ flex: 1 }}>
                            Delete
                        </IonButton>
                    )}
                    <IonButton color="primary" fill="solid" onClick={handleSave} style={{ flex: 2 }}>
                        {task.isNew ? "Create Task" : "Save Changes"}
                    </IonButton>
                </div>
            </IonFooter>
        </IonModal>
    );
};

export default TaskModal;
