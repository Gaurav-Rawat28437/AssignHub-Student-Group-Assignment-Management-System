
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ExternalLink,
  CalendarDays,
  Users,
  CheckCircle,
  Clock,
  ClipboardList,
  X,
  Upload,
  FileText,
  Link as LinkIcon
} from "lucide-react";
import toast from "react-hot-toast";

import Sidebar from "../components/Sidebar";
import StudentNavbar from "../components/StudentNavbar";
import {
  fetchDashboardData,
  confirmAssignment
} from "../utils/dashboardSlice";
import {
  submitIndividualAssignment
} from "../services/assignmentService";

function StudentAssignments() {
  const dispatch = useDispatch();

  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [confirmationStep, setConfirmationStep] = useState(0);
  const [isConfirming, setIsConfirming] = useState(false);
  const [submissionUrls, setSubmissionUrls] = useState({});
  const [submittingAssignment, setSubmittingAssignment] = useState(null);

  const { assignments, groups, status } = useSelector(
    (state) => state.dashboard
  );

  const currentUser = useSelector(
    (state) => state.user.user
  );

  useEffect(() => {
    dispatch(fetchDashboardData());
  }, [dispatch]);

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const openConfirmation = (assignment, group) => {
    setSelectedSubmission({
      assignmentId: assignment.id,
      groupId: group.id,
      groupName: group.name,
      assignmentTitle: assignment.title
    });

    setConfirmationStep(1);
  };

  const closeConfirmation = () => {
    if (isConfirming) return;

    setSelectedSubmission(null);
    setConfirmationStep(0);
  };

  const handleFinalConfirm = async () => {
    if (!selectedSubmission || isConfirming) return;

    try {
      setIsConfirming(true);

      await dispatch(
        confirmAssignment({
          assignmentId: selectedSubmission.assignmentId,
          groupId: selectedSubmission.groupId
        })
      ).unwrap();

      toast.success("Submission confirmed successfully");

      setSelectedSubmission(null);
      setConfirmationStep(0);
    } catch (error) {
      toast.error(error || "Submission confirmation failed");
    } finally {
      setIsConfirming(false);
    }
  };

  const handleIndividualSubmit = async (e, assignmentId) => {
    e.preventDefault();

    const fileUrl = submissionUrls[assignmentId]?.trim();

    if (!fileUrl) {
      toast.error("Please enter your submission link");
      return;
    }

    try {
      const parsedUrl = new URL(fileUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        toast.error("Please enter a valid HTTP or HTTPS URL");
        return;
      }
    } catch {
      toast.error("Please enter a valid URL");
      return;
    }

    try {
      setSubmittingAssignment(assignmentId);

      await submitIndividualAssignment(assignmentId, fileUrl);

      toast.success("Assignment submitted successfully");

      setSubmissionUrls((prev) => ({
        ...prev,
        [assignmentId]: ""
      }));

      await dispatch(fetchDashboardData()).unwrap();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to submit assignment"
      );
    } finally {
      setSubmittingAssignment(null);
    }
  };

  const getAssignmentGroups = (assignment) => {
    if (assignment.assignToAll) {
      return groups;
    }

    const assignedGroupIds = assignment.groups?.map(
      (item) => Number(item.groupId)
    ) || [];

    return groups.filter((group) =>
      assignedGroupIds.includes(Number(group.id))
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar />

      <div className="ml-[76px] min-w-0 flex-1 transition-all duration-300 peer-hover:ml-[260px]">
        <StudentNavbar />

        <main className="p-6 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              My Assignments
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              View your assignments, submit your work and track progress.
            </p>
          </div>

          {status === "loading" && (
            <div className="mt-8 text-sm text-slate-500">
              Loading assignments...
            </div>
          )}

          {status === "failed" && (
            <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
              Failed to load assignments. Please try again.
            </div>
          )}

          {status === "succeeded" && assignments.length === 0 && (
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center">
              <ClipboardList
                size={40}
                className="mx-auto text-slate-300"
              />

              <h2 className="mt-4 font-semibold text-slate-800">
                No assignments yet
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Your assigned tasks will appear here.
              </p>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-5 xl:grid-cols-2">
            {assignments.map((assignment) => {
              const isIndividual =
                assignment.submissionType === "INDIVIDUAL";

              const individualSubmission =
                assignment.submissions?.find(
                  (submission) =>
                    Number(submission.studentId) === Number(currentUser?.id) &&
                    !submission.groupId
                );

              const isIndividualSubmitted =
                individualSubmission?.submitted === true;

              const assignmentGroups = isIndividual
                ? []
                : getAssignmentGroups(assignment);

              const confirmedCount = assignmentGroups.filter((group) =>
                assignment.submissions?.some(
                  (submission) =>
                    Number(submission.groupId) === Number(group.id) &&
                    submission.confirmed
                )
              ).length;

              const isCompleted =
                assignmentGroups.length > 0 &&
                confirmedCount === assignmentGroups.length;

              const isOverdue =
                assignment.dueDate &&
                new Date(assignment.dueDate) < new Date();

              return (
                <div
                  key={assignment.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold text-slate-900">
                        {assignment.title}
                      </h2>

                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        {assignment.description}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                        isIndividualSubmitted || (!isIndividual && isCompleted)
                          ? "bg-green-50 text-green-700"
                          : "bg-orange-50 text-orange-700"
                      }`}
                    >
                      {isIndividual
                        ? isIndividualSubmitted
                          ? "Submitted"
                          : "Pending"
                        : isCompleted
                          ? "Completed"
                          : "Pending"}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {isIndividual
                        ? "Individual Assignment"
                        : "Group Assignment"}
                    </span>

                    {assignment.course?.name && (
                      <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700">
                        {assignment.course.name}
                      </span>
                    )}
                  </div>

                  <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <CalendarDays size={17} />

                      <span>
                        Due: {formatDate(assignment.dueDate)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Clock
                        size={17}
                        className={isOverdue ? "text-red-500" : "text-slate-500"}
                      />

                      <span
                        className={isOverdue ? "text-red-600" : "text-slate-500"}
                      >
                        {isOverdue ? "Deadline passed" : "Deadline upcoming"}
                      </span>
                    </div>

                    {isIndividual ? (
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        {isIndividualSubmitted ? (
                          <CheckCircle size={17} className="text-green-600" />
                        ) : (
                          <FileText size={17} className="text-orange-600" />
                        )}

                        <span>
                          {isIndividualSubmitted
                            ? `Submitted on ${formatDate(individualSubmission.submittedAt)}`
                            : "Your individual submission is pending"}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <Users size={17} />

                          <span>
                            {assignmentGroups
                              .map((group) => group.name)
                              .join(", ") || "No matching groups"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          {isCompleted ? (
                            <CheckCircle size={17} className="text-green-600" />
                          ) : (
                            <Clock size={17} className="text-orange-600" />
                          )}

                          <span>
                            {isCompleted
                              ? "Submission confirmed"
                              : `${confirmedCount} of ${assignmentGroups.length} groups confirmed`}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {isIndividual ? (
                    <div className="mt-6 border-t border-slate-100 pt-5">
                      {isIndividualSubmitted ? (
                        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-green-700">
                            <CheckCircle size={18} />
                            Assignment Submitted
                          </div>

                          {individualSubmission.submissionUrl && (
                            <a
                              href={individualSubmission.submissionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-3 flex items-center gap-2 break-all text-sm text-blue-700 hover:underline"
                            >
                              <LinkIcon size={16} className="shrink-0" />
                              View Submitted Work
                              <ExternalLink size={14} className="shrink-0" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <form
                          onSubmit={(e) =>
                            handleIndividualSubmit(e, assignment.id)
                          }
                        >
                          <label className="mb-2 block text-sm font-medium text-slate-700">
                            Submission Link
                          </label>

                          <input
                            type="url"
                            value={submissionUrls[assignment.id] || ""}
                            onChange={(e) =>
                              setSubmissionUrls((prev) => ({
                                ...prev,
                                [assignment.id]: e.target.value
                              }))
                            }
                            placeholder="Paste your Google Drive or project URL"
                            disabled={
                              isOverdue ||
                              submittingAssignment === assignment.id
                            }
                            className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 disabled:bg-slate-50"
                          />

                          <button
                            type="submit"
                            disabled={
                              isOverdue ||
                              submittingAssignment === assignment.id
                            }
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Upload size={17} />

                            {submittingAssignment === assignment.id
                              ? "Submitting..."
                              : "Submit Assignment"}
                          </button>
                        </form>
                      )}
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      {assignmentGroups.map((group) => {
                        const isGroupConfirmed =
                          assignment.submissions?.some(
                            (submission) =>
                              Number(submission.groupId) === Number(group.id) &&
                              submission.confirmed
                          );

                        const leaderId =
                          group.leaderId || group.createdById;

                        const isLeader =
                          Number(leaderId) === Number(currentUser?.id);

                        return (
                          <div
                            key={group.id}
                            className="flex flex-col justify-between gap-3 rounded-lg border border-slate-100 p-3 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-800">
                                {group.name}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {isGroupConfirmed
                                  ? "Submission confirmed"
                                  : "Confirmation required"}
                              </p>
                            </div>

                            {isGroupConfirmed ? (
                              <span className="flex shrink-0 items-center gap-1 rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
                                <CheckCircle size={14} />
                                Confirmed
                              </span>
                            ) : isLeader ? (
                              <button
                                onClick={() =>
                                  openConfirmation(assignment, group)
                                }
                                className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-700"
                              >
                                Confirm Submission
                              </button>
                            ) : (
                              <span className="shrink-0 rounded-lg bg-orange-50 px-3 py-2 text-xs font-medium text-orange-700">
                                Awaiting Group Leader
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {assignment.fileUrl && (
                    <a
                      href={assignment.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Open Assignment Instructions
                      <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          {selectedSubmission && confirmationStep === 1 && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Submission Confirmation
                  </h2>

                  <button
                    onClick={closeConfirmation}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={20} />
                  </button>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">
                  Have you uploaded your assignment to the OneDrive submission link?
                </p>

                <p className="mt-2 text-sm font-medium text-slate-800">
                  {selectedSubmission.assignmentTitle}
                </p>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    onClick={closeConfirmation}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    No, Cancel
                  </button>

                  <button
                    onClick={() => setConfirmationStep(2)}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                  >
                    Yes, I have submitted
                  </button>
                </div>
              </div>
            </div>
          )}

          {selectedSubmission && confirmationStep === 2 && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Final Confirmation
                  </h2>

                  <button
                    onClick={closeConfirmation}
                    disabled={isConfirming}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                  >
                    <X size={20} />
                  </button>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">
                  Are you sure you want to confirm the submission of{" "}
                  <span className="font-semibold text-slate-900">
                    {selectedSubmission.assignmentTitle}
                  </span>{" "}
                  for group{" "}
                  <span className="font-semibold text-slate-900">
                    {selectedSubmission.groupName}
                  </span>
                  ?
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Once confirmed, your group submission status will be updated.
                </p>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    onClick={() => setConfirmationStep(1)}
                    disabled={isConfirming}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Back
                  </button>

                  <button
                    onClick={handleFinalConfirm}
                    disabled={isConfirming}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isConfirming ? "Confirming..." : "Confirm Submission"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default StudentAssignments;
