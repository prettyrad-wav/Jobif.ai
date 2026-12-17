# Jobif.ai

A game layer over the job hunt for new developers without a CS degree. It turns the work that most improves their odds into Tracks with self-set Commitments, Streaks and Milestones.

## Tracks

**Track**:
One of the parallel areas of the job hunt that a job seeker works on at the same time. Tracks run concurrently, not in sequence.
_Avoid_: Step, phase, stage

**Project Track**:
The Track for building one real project that solves a real problem for real users.
_Avoid_: Portfolio step

**Project**:
A real project the job seeker builds, with its repo, what problem it solves and for whom, and its own MVP and First User Milestones. A Project is Active, Deferred, Launched or Abandoned. Only the Active Project's Milestones send Reminders.
_Avoid_: App, portfolio piece

**Active Project**:
The one Project the Project Track currently measures. Making another Project active makes the previous one Deferred.

**Networking Track**:
The Track for meeting people in tech in person, mainly at local events.

**Job Search Track**:
The Track for finding jobs and steadily sending targeted Applications. Its Commitment counts Applications.
_Avoid_: Application Track

**Interview Prep Track**:
The Track for closing technical knowledge gaps: explaining your own code and solving algorithm problems.
_Avoid_: LeetCode track, study track

## Progress

**Commitment**:
A user-set target number of actions per Period on a Track, such as "apply to 7 jobs per week."
_Avoid_: Goal, quota

**Period**:
The repeating window that a Commitment is measured over. The Networking Track's Period is a month; every other Track's is a week. The job seeker doesn't choose it.

**Streak**:
The number of consecutive Periods in which a Commitment was met. Streaks count Periods, never days.

**Streak Freeze**:
A banked protection that is used up automatically to keep a Streak alive through one missed Period. Earned by meeting a Commitment for several consecutive Periods.
_Avoid_: Skip, pass, grace period

**Push-day**:
A calendar day on which the job seeker authored at least one commit to their Active Project's repo. The Project Track's Commitment is measured in Push-days.
_Avoid_: Commit day, coding day

**Milestone**:
A one-time goal with a target date, such as "MVP done" or "first real user." When the date arrives you either hit it or reschedule it, and missing one never breaks a Streak.
_Avoid_: Deadline

**MVP Milestone**:
The Project Track Milestone for having a minimum viable version of the job seeker's real project working. Refers only to the job seeker's project, never to Jobif.ai's own releases.

**First User Milestone**:
The Project Track Milestone for the first real person outside the job seeker using their project.

**Pivot Checkpoint**:
A Milestone marking the date when, if no junior dev role has been landed, the job seeker widens their search to adjacent roles.

**Achievement**:
A permanent award for hitting a Milestone, a Streak length, or a notable outcome.
_Avoid_: Badge, trophy

## Networking

**Event**:
An in-person tech networking event at a real venue; online events are not Events. Most Events are Public Events, shared by every job seeker, who may each mark one as going. Only the job seeker who added an Event can change it, and once anyone else is going it can be cancelled but not deleted.
_Avoid_: Meetup (one source among many)

**Public Event**:
An Event in the shared pool, which every job seeker can see if it's within their chosen distance. Every Event added by hand is Public.

**Private Event**:
An Event only one job seeker can see: one their AI Search found that they haven't marked as going yet. Marking it as going makes it Public.

**Friend**:
Another job seeker connected to this one by a request the other accepted. Friends see which Events each other are going to, and only Friends can be sent Events or Job Leads.
_Avoid_: Follower, connection (that's a Contact)

**Friend Invite Link**:
A personal link a job seeker sends to people they know. Opening it signs the person up if needed and sends a Friend request to whoever shared it.
_Avoid_: Referral link

**Invite**:
An Event one job seeker sends to a Friend, asking them to go too. The Friend accepts, which marks them as going, or declines.
_Avoid_: Share (that's for Job Leads)

**Event Debrief**:
The required check-in after an Event the job seeker was going to: whether they attended, who they met, and what came of it. Attendance confirmed here is what counts toward the Networking Commitment.
_Avoid_: Survey, follow-up form

**Contact**:
A person the job seeker knows from their job hunt: met at an Event, in a Conversation, or through an Application, with how to reach them and where they came from. Deleting a Contact erases their details but keeps the Conversations with them.
_Avoid_: Lead

**Conversation**:
A one-on-one networking chat outside an Event, such as a coffee chat or a short call, always with a Contact: either one already known or a new one met in the moment. It counts toward the Networking Commitment like an attended Event.
_Avoid_: Meeting, coffee chat

## Applications

**Job Lead**:
A discovered job posting that the job seeker has not applied to yet.
_Avoid_: Job, posting, listing

**Job Goals**:
What the job seeker is looking for: target job titles, location and distance, job types (in-person, remote, hybrid, travel) and a minimum salary. Discovery uses them to find Job Leads, and AI Ranking uses them with the job seeker's resume.
_Avoid_: Preferences, filters

**Shared Job Lead**:
A Job Lead one job seeker sends to a Friend. It joins the Friend's own Job Leads, marked with who sent it.
_Avoid_: Invite (that's for Events), referral

**Application**:
A job the job seeker has applied to. Applications count toward the Job Search Commitment. Its status is Applied, Interviewing, Offer, Rejected or No Response. Applied, Interviewing and Offer are Active; Rejected and No Response are Inactive.
_Avoid_: Inactive as a status

**Follow-up**:
The date the job seeker plans to check in on an Application, and optionally the Contact to check in with. A Reminder is sent that day.
_Avoid_: Referral (usually a different person)

**Referral**:
The Contact who led the job seeker to an Application. An Application has at most one, and it is often not the Follow-up Contact.
_Avoid_: Warm intro (that's the Achievement), recommendation

**No Response**:
The status of an Application still at Applied or Interviewing when 30 days have passed since the later of its last status change and its Follow-up date. Setting its status again, even to the same one, starts the 30 days over.
_Avoid_: Ghosted

## Engagement

**Notification**:
Something the app tells the job seeker, listed in their notifications and also sent as a push notification if they allow that kind. Its kinds are Reminders, Achievements (including hitting a Milestone), Friends (requests, Invites and Shared Job Leads) and Discovery (new Job Leads and Events found).
_Avoid_: Alert, Nudge

**Reminder**:
A Notification asking the job seeker to act, such as falling behind a Commitment, an Event Debrief waiting or a Milestone due. It also covers the halfway check-in on monthly Commitments, which is sent whether the job seeker is ahead or behind.
_Avoid_: Nudge, alert

**Discovery**:
Finding what's new for the job seeker: Job Leads that match their Job Goals, from job listing sources, and Events newly added near them. It runs automatically every day, without AI.
_Avoid_: Scraping

**AI Ranking**:
Ordering the job seeker's Job Leads by how well each fits their experience, with a reason for each, using their own AI key. It only reads results Discovery already found and never searches the web. By default it runs only when asked. The job seeker can instead have it run after each Discovery, which happens only if they've used the app in the last 7 days.

**AI Search**:
A web search for Events or Job Leads that the job seeker starts by hand, using their own AI key. Its results are kept apart from Discovery's and are flagged as possibly stale after a while. An Event it finds is a Private Event until the job seeker marks it as going.
