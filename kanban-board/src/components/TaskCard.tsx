import {
    IonCard,
    IonCardContent,
    IonIcon
} from "@ionic/react";
import {
    attachOutline,
    checkboxOutline,
    calendarOutline,
    personCircleOutline
} from "ionicons/icons";
import "./TaskCard.css";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";

interface Props {
    task: any;
    onClick?: () => void;
}

const getAvatarUrl = (user: any): string | null => {
    if (!user) return null;
    if (typeof user === 'string') return user;
    if (typeof user === 'object' && user.avatar) return user.avatar;
    return null;
};

const StackAvatar: React.FC<{ user: any; index: number }> = ({ user, index }) => {
    const [failed, setFailed] = useState(false);
    const url = getAvatarUrl(user);

    return (
        <div className="stack-item" style={{ zIndex: 10 - index }}>
            {url && !failed ? (
                <img
                    src={url}
                    alt="avatar"
                    className="stack-img"
                    onError={() => setFailed(true)}
                />
            ) : (
                <div className="stack-fallback">
                    <IonIcon icon={personCircleOutline} />
                </div>
            )}
        </div>
    );
};

const TaskCard: React.FC<Props> = ({ task, onClick }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
    };

    const getProgressValue = (prog: string) => {
        if (!prog) return 0;
        const parts = prog.split('/').map(Number);
        if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1]) || parts[1] === 0) return 0;
        return (parts[0] / parts[1]) * 100;
    };

    const assignees = task.assignees || [];

    return (
        <div ref={setNodeRef} style={style} onClick={onClick}>
            <IonCard className={`task-card-main ${isDragging ? "dragging" : ""}`}>
                {task.cover && (
                    <div className="card-cover-wrapper">
                        <img src={task.cover} alt="cover" />
                    </div>
                )}

                <IonCardContent className="card-content-area">
                    <div {...listeners} {...attributes}>
                        <div className={`tag-label ${(task.label || 'feature').toLowerCase()}`}>
                            {(task.label || 'feature').toUpperCase()}
                        </div>

                        <h4 className="card-task-title">{task.title}</h4>

                        <div className="card-pb-container">
                            <div className="card-pb-bg">
                                <div className="card-pb-fill" style={{ width: `${getProgressValue(task.progress)}%` }}></div>
                            </div>
                        </div>
                    </div>

                    <div className="task-footer">
                        <div className="footer-left">
                            <div className="card-date-badge">
                                <IonIcon icon={calendarOutline} />
                                <span>{task.dueDate || '-'}</span>
                            </div>

                            <div className="card-stat-item">
                                <IonIcon icon={attachOutline} />
                                <span>{task.attachments ? task.attachments.length : 0}</span>
                            </div>

                            <div className="card-stat-item">
                                <IonIcon icon={checkboxOutline} />
                                <span>{task.progress || "0/0"}</span>
                            </div>
                        </div>

                        <div className="footer-right">
                            <div className="card-assignee-stack">
                                {assignees.length > 0 ? (
                                    <>
                                        {assignees.slice(0, 3).map((user: any, idx: number) => (
                                            <StackAvatar key={idx} user={user} index={idx} />
                                        ))}
                                        {assignees.length > 3 && (
                                            <div className="more-count">
                                                +{assignees.length - 3}
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="stack-item">
                                        <div className="stack-fallback">
                                            <IonIcon icon={personCircleOutline} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </IonCardContent>
            </IonCard>
        </div>
    );
};

export default TaskCard;
