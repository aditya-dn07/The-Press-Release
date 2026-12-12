import 'server-only';

export const sampleReleases = [
  {
    slug: 'small-business-software',
    title: 'New software concept brings everyday business tasks into one workspace',
    category: 'Technology',
    company: 'Fictional software studio',
    summary: 'A fictional product announcement showing how a small team could introduce a practical tool for managing projects, invoices and customer updates.',
    image: '/assets/saas_funding.png',
    alt: 'Illustrative office scene with a team discussing business software',
    body: `This fictional announcement introduces a software concept designed around the everyday administration of a small business. It is an example of a product press release, not a real launch or an offer to purchase software.

## A simpler view of daily work

The proposed workspace brings project notes, invoice reminders and customer updates into a single overview. In this example, its purpose is to help a small team see what needs attention without moving between several disconnected lists.

The concept focuses on a few ordinary questions: which jobs are active, which customer conversations need a reply, and which administrative tasks are still outstanding. A shared activity view would make those questions easier to discuss during a short team meeting.

## Starting with a focused pilot

Rather than promising to solve every business problem, the fictional studio proposes a small pilot. Participants would try the concept with a limited workflow, identify confusing steps and suggest improvements before any wider release.

The sample does not claim time savings, revenue growth or integrations that have not been demonstrated. A real announcement would need to explain availability, pricing, data handling and support arrangements using confirmed information.

## What a useful launch announcement includes

A clear product release describes who the product is for, what it does and what readers can do next. Screenshots or an approved demonstration can help explain the experience, while precise feature descriptions make the announcement easier to assess.

For a real launch, the final release should also identify an authorised media contact and link to verified product information. No contact details or registration links are provided here because the organisation and product are fictional.

## About this example

This sample was created to demonstrate a technology announcement on The Press Release. The organisation, product and activities described above are illustrative. The image is sample artwork and is not evidence of a real company or event.`,
  },
  {
    slug: 'reusable-packaging-pilot',
    title: 'Packaging pilot explores a return-and-reuse approach for local deliveries',
    category: 'Business & sustainability',
    company: 'Fictional packaging business',
    summary: 'An illustrative business announcement about testing reusable delivery packaging, collecting feedback and measuring results before making environmental claims.',
    image: '/assets/sustainable_packaging.png',
    alt: 'Illustrative delivery boxes stacked on a warehouse pallet',
    body: `A fictional packaging business is exploring a small return-and-reuse pilot for local deliveries. This sample shows how an organisation could describe an early trial without presenting unverified environmental benefits as established results.

## Testing the full return journey

In this example, the pilot considers more than the delivery container itself. It also examines how customers would return packaging, how items would be inspected, and what cleaning or replacement steps would be needed before the next use.

The aim is to learn whether the proposed process is practical for both the business and its customers. A successful demonstration would need a clear return process, suitable handling arrangements and packaging that remains fit for its intended use.

## Evidence before claims

The fictional team plans to record how many containers are returned, how often they can be reused and where the process creates extra work. Those observations would help the team decide what to change before considering a larger trial.

This sample makes no claim about carbon savings, recycling performance or waste reduction. A real release should distinguish trial objectives from measured outcomes and explain the evidence behind any environmental statement.

## Listening to customers and delivery teams

Feedback would form a central part of the example pilot. Customers could describe whether instructions are clear, while delivery staff could highlight practical issues with collection, storage and handling.

The fictional business would review that feedback alongside its operational records. If the return process proved inconvenient or unreliable, the next step would be to revise the trial rather than announce a wider rollout prematurely.

## About this example

This is a fictional sample press release. No pilot, product certification or commercial partnership is being announced. A real version would include confirmed dates, participating organisations, an authorised contact and evidence supporting its claims. The accompanying image is illustrative sample artwork.`,
  },
  {
    slug: 'grower-learning-programme',
    title: 'Grower learning programme puts practical observation at the centre of field workshops',
    category: 'Agriculture & community',
    company: 'Fictional growers network',
    summary: 'A fictional community announcement illustrating a programme of practical workshops, shared observations and responsible discussion of farm information.',
    image: '/assets/agri_tech.png',
    alt: 'Illustrative scene of a grower reviewing field information on a tablet',
    body: `A fictional growers network is outlining a practical learning programme built around field observation and small-group discussion. This sample demonstrates a community announcement; it is not an invitation to a real event.

## Learning from everyday observations

The proposed sessions would give participants a structured way to discuss what they observe in the field. Topics could include keeping useful notes, comparing observations over time and preparing questions for appropriately qualified advisers.

The programme would focus on sharing methods for recording information, rather than prescribing the same approach for every property. Conditions vary, and observations need to be interpreted in their local context.

## Making digital tools approachable

In this example, a workshop could demonstrate how a simple digital record helps organise field notes and photographs. Participants would be able to compare a paper-based workflow with a digital one and discuss which format suits their circumstances.

The fictional programme does not endorse a particular device or service. It makes no promise about yields, resource savings or financial returns. Those outcomes would require evidence and appropriate assessment beyond the scope of this sample announcement.

## Respecting participants and their information

A real programme would need to explain how information is collected and shared. Permission would be needed before using identifiable photographs, publishing a participant's observations or sharing information about a property.

Confirmed event details would also matter: the location, access arrangements, expected duration, registration process and cancellation contact should all be easy to find. Those details are intentionally absent here because no event is taking place.

## About this example

This article is fictional sample content created for The Press Release. The network and programme described above are illustrative, and the image is sample artwork. It should not be treated as professional advice, an event listing or a report of an actual organisation's activities.`,
  },
] as const;

export function sampleRelease(slug: string) {
  return sampleReleases.find(article => article.slug === slug);
}
