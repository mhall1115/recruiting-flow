// Original mortgage recruiting copy. No unverified compensation or company claims.
const pack=(id,name,audience,goal,entries)=>({id,name,audience,goal,steps:entries.map(([day,subject,body])=>({day,subject,body:'Hi {{first}},\n\n'+body}))});
export const catalog=[
pack('applicant','Applicant → interview','Applicant','Get a qualified applicant onto your calendar.',[
[0,'Your loan officer application','Thanks for applying for our mortgage loan officer opportunity. I would like to hear a little about your current business, the markets you serve and what you are looking for in your next company.\n\nWould you have 15 minutes this week for an introductory conversation?'],
[2,'A quick question about your application','Before we schedule, I want to make sure the opportunity fits what you actually want. Are you currently originating primarily self-generated business, and which states are you licensed in?\n\nA quick reply is fine, or we can cover it on a call.'],
[5,'What matters most in your next move?','Most experienced originators I speak with are evaluating more than compensation. Pricing, underwriting, processing, control of their pipeline and the support they receive all matter.\n\nWhich of those is most important to you? I would rather start there than give you a generic recruiting pitch.'],
[8,'Still considering a new opportunity?','I wanted to check whether you are still exploring the loan officer role. If so, I can set aside some time to talk through the business model, how compensation is structured and what the transition would involve.\n\nIf you have already found the right fit, no worries at all.'],
[12,'A candid career conversation','You do not need to be ready to make a move to have a conversation. It is just a chance to compare what you have now against what you would want next, without any obligation.\n\nWould a short call be worthwhile?'],
[17,'Questions before we talk?','If you have a specific question about compensation, technology, licensing or operational support, send it my way. We can cover the details that matter to you before talking about any next steps.'],
[24,'Should I keep your application open?','I know production comes first and inboxes get busy. Would you prefer to connect now, revisit this later, or close out your application for the time being? Any of those is completely fine.'],
[32,'Closing the loop on your application','I will pause my follow-ups for now. If you decide it is worth comparing opportunities down the road, just reply to this email and we can pick up where we left off.\n\nThanks again for your interest.']]),
pack('cold','Experienced LO → discovery call','Cold outreach','Open a real conversation without a hard sell.',[
[0,'A question about your mortgage business','I am reaching out because I recruit experienced mortgage originators. When you think about the next 12 months, is your current platform giving you the pricing, operations and autonomy you need to grow your business?\n\nIf there is something you would change, I would be interested in hearing what it is. Open to a brief conversation?'],
[4,'Where is the friction in your business?','A lot of experienced originators do not need another recruiting pitch. They need fewer obstacles between an application and a closing. I would be curious whether your biggest opportunity right now is pricing, speed, support or simply having more control.\n\nHappy to compare notes if it is relevant to you.'],
[9,'Not just a basis-point conversation','Headline compensation only tells part of the story. The economics that actually matter include the cost of doing business, time spent chasing files and the ability to compete on loans you already generate.\n\nAre you satisfied with the tradeoffs at your current company?'],
[15,'Your pipeline, your clients','When evaluating a platform, I like to start with how an originator builds and protects their own business. What does a good relationship with operations, leadership and your referral partners look like for you?\n\nIf that is a conversation you are having, I would welcome the opportunity to talk.'],
[22,'Would it make sense to compare?','If you are not actively looking, that is perfectly fine. A comparison can still help you understand what options exist and which questions to ask when the timing is right.\n\nWould you be open to 15 minutes, or would another time be better?'],
[31,'Timing','I do not want to interrupt your production. Is changing companies something you are considering this year, something for later, or not on your radar at all? A one-line answer is plenty.'],
[42,'I will leave it here','I will stop my follow-ups here. If you ever want to compare lending models, economics or ways to build your business, feel free to reach out.\n\nWishing you continued success.']]),
pack('retail','Retail originator → platform comparison','Cold outreach','Explore retail fit, operational friction and autonomy.',[
[0,'What would you change about your platform?','I work with experienced retail originators evaluating their next move. If you could change one thing about your current lending platform, what would it be? Would you be open to comparing notes?'],
[4,'Do your files move the way they should?','The difference between a productive week and a frustrating one is often what happens after an application comes in. How do you feel about communication, decision-making and turnaround on your loans?'],
[9,'Competitive on the loans you want','I would be curious how often you lose business because of something outside your control, whether pricing, product availability or process. That is a useful place to start a platform conversation.'],
[15,'Support when you actually need it','For a self-generating LO, the support that matters is the support they can actually use. What would a stronger relationship with processing, underwriting or leadership look like to you?'],
[23,'A real side-by-side comparison','If you are willing to share the factors you care about, we can have a practical conversation about how different retail models address them. No assumptions about your current employer or your plans.'],
[34,'Leaving the door open','I will step back for now. If your needs change or you want a fresh perspective on the retail market, I would be glad to connect.']]),
pack('broker','Broker owner / broker LO → compare models','Cold outreach','Discuss total economics and control without disparaging brokerage.',[
[0,'Broker freedom vs. operating friction','I am interested in how independent mortgage professionals balance lender access, margin and the work it takes to get a file closed. Is your current model delivering the balance you wanted?'],
[5,'What does freedom cost in practice?','The useful comparison is not simply LPC versus retail compensation. The questions are how you price, what expenses you carry, who supports files and what you have to do yourself. Which matters most to you?'],
[11,'The operations side of the equation','Do you prefer to own every operational decision, or would you value a platform that takes certain burdens off your plate? There is no universally right answer. I would like to hear yours.'],
[18,'Protecting referral relationships','One of the biggest concerns with any move is continuity for your referral partners and borrowers. What would you need to see before you would even consider a different model?'],
[27,'A transparent comparison','If you are curious, we can compare the questions that determine your actual net economics and flexibility. I will avoid assuming that one model is better for everyone.'],
[38,'Is this even on your radar?','Is the idea of comparing models relevant now, later or not at all? A quick answer helps me respect your time.'],
[50,'Closing the loop','I will leave it here for now. If you want a candid discussion about the tradeoffs of different mortgage lending models later, my door is open.']]),
pack('bank','Bank originator → independent production','Cold outreach','Discuss transition fit and lending model differences.',[
[0,'A question about your origination model','I am interested in experienced mortgage professionals who are curious about different ways to originate. Are you primarily generating your own relationships, working bank referrals, or some combination?'],
[5,'What would you want to keep?','A change in lending model can affect product access, support, compensation and the source of your business. Which parts of your current setup would you want to preserve?'],
[11,'Building a portable referral business','For someone with strong self-generated relationships, the ability to support those relationships matters. What would you need from another platform to make a transition practical? Please do not share confidential customer information.'],
[19,'Understanding the economics','Compensation structures vary substantially between bank and non-bank lending. We can discuss how to evaluate the actual economics and risks before you consider any move.'],
[30,'Would a comparison be useful?','If you want to explore the options without committing to anything, I would welcome a short call. If you are happy where you are, I respect that too.'],
[44,'Keeping in touch','I will pause outreach. If your priorities change, feel free to contact me for a conversation.']]),
pack('team','Producing branch or team leader','Cold outreach','Understand leadership, economics and support needs.',[
[0,'Your team’s next stage of growth','I am reaching out to leaders who have built a producing mortgage team. As you plan for the next year, what are the biggest constraints on growth: recruiting, pricing, overhead, staffing or operations?'],
[5,'How much control do you actually have?','A leadership title does not always mean control over the decisions that affect a team. Are there areas where you wish you had more autonomy, or is your current setup working well?'],
[12,'Branch economics deserve a closer look','A gross revenue number does not tell you what the branch actually keeps. I would be interested in discussing how you think about staffing, cost allocation, production and operational support, without asking for confidential figures.'],
[22,'The team transition question','Any platform decision needs to work for the leader and the team. What would your people need to see before a conversation about alternatives would make sense?'],
[36,'Open invitation','I know your team and production come first. I will step back for now, but if a candid leadership conversation is useful later, I would welcome it.']]),
pack('reengage','Previous applicant → reconnect','Applicant','Reopen a permitted prior recruiting relationship.',[
[0,'Checking in since your application','We have had an opportunity to connect through your application in the past. I wanted to see how things are going and whether your career priorities have changed. Are you still open to exploring opportunities?'],
[7,'Has anything changed on your end?','Sometimes the right opportunity is a matter of timing. If your circumstances or expectations have changed since your application, I would be glad to hear what is different.'],
[15,'What would make a move worthwhile?','Rather than assume that the same opportunity fits today, I would like to understand what would actually make a change worthwhile for you now.'],
[26,'Keep in touch or close the loop?','Would you like to reconnect, revisit this in a future quarter, or have me close the loop? Any of those is fine.'],
[40,'Leaving it with you','I will pause my follow-ups. If you would like to reconnect at any point, just reply.']]),
pack('nurture','Longer-term conversations','Cold outreach','Keep a respectful low-frequency professional connection.',[
[0,'Staying connected','If now is not the right time to explore a move, I understand. I wanted to leave the door open for a professional conversation when it makes sense.'],
[21,'One question for your planning','As you plan production for the next quarter, what is one area of your business you would like to improve? No recruiting commitment required.'],
[49,'What has shifted?','The mortgage business changes quickly. I am curious whether your priorities around growth, support or your lending model have shifted since we connected.'],
[80,'A resource conversation','If you are evaluating how to grow your business, I would be happy to compare questions to ask about pricing, operations and referral support.'],
[115,'Checking timing','Do you still see value in staying in touch? I am happy to pause or reconnect at a more useful time.'],
[150,'Respecting your inbox','I will close out these follow-ups. Feel free to reach out if a conversation would be useful in the future.']]),
pack('interview','Interview preparation','Manual only','Prepare for an agreed interview; do not enroll in automated prospect outreach.',[
[0,'Before our conversation','Thanks for agreeing to talk. I would like to understand your experience, business sources, licensing and priorities. Feel free to bring any questions you have; no confidential information is needed.'],
[1,'What we will cover','Our conversation can cover the role, business model, expectations, support and next steps. If there is a specific topic you want to prioritize, let me know.'],
[3,'Any questions before we connect?','If your schedule changes or you have questions beforehand, reply and we can coordinate. Looking forward to speaking with you.']]),
pack('post','Post-interview follow-up','Manual only','Follow up on a completed interview.',[
[0,'Thank you for your time','Thank you for taking the time to speak with me. I appreciated hearing what matters to you in your mortgage business. Please let me know if anything from our conversation needs clarification.'],
[3,'Questions from our conversation','After having time to think about our discussion, what questions or concerns are still open? I would rather address those directly than assume you are ready for next steps.'],
[7,'Where do you stand?','Do you feel it makes sense to continue the discussion, or would it be more helpful to pause? Your feedback will help us determine the right next step.'],
[14,'Closing the interview loop','I will pause here unless you have additional questions or would like to continue. Thank you again for your time and consideration.']]),
pack('offer','Offer discussion follow-up','Manual only','Clarify an existing offer without implying new commitments.',[
[0,'Questions about your offer','I wanted to check that you have what you need to review the offer and its written terms. Are there any items you would like to discuss or clarify?'],
[3,'The details matter','If you have questions about compensation, expectations, support or the transition, let us address them clearly before you make a decision.'],
[7,'What remains open?','Is there anything preventing you from being able to evaluate the offer fully? I am available to discuss the outstanding questions.'],
[12,'Next steps','Please let me know whether you would like to continue discussing the offer or need to pause. We can coordinate appropriately without assuming a decision.']]),
pack('year','Professional relationship → annual check-ins','Cold outreach','Monthly opt-out-friendly check-ins only with documented permission.',[
[0,'Keeping the conversation open','If it is useful, I would like to stay connected as you develop your mortgage business. Let me know if you would rather not receive follow-ups.'],
[30,'How is your quarter shaping up?','I hope your pipeline is shaping up well. Are you focusing more on deepening referral relationships, improving conversion or building new sources of business?'],
[60,'A question on operational support','What is the single operational improvement that would free up the most time for you? It is a question worth revisiting as your production changes.'],
[90,'Your business priorities','At this point in the year, are your priorities still the same as when you set your goals? I would be interested in hearing what has changed.'],
[120,'Referral relationships','How are you thinking about supporting your referral partners this season? Strong execution and communication often matter as much as any marketing effort.'],
[150,'Revisiting your platform','Does your lending setup still fit the way you want to run your business? If you want to compare questions to ask, I am available.'],
[180,'Midyear check-in','How is your annual production plan progressing? No need to share actual numbers; I am more interested in what is working and where you see room to improve.'],
[210,'Growth or efficiency?','When you think about your next phase, is your bigger goal to increase volume, improve efficiency or create a better balance?'],
[240,'Planning ahead','As you look toward the coming months, what would you want to see from your lending platform to make your goals easier to reach?'],
[270,'A fresh perspective','If a candid perspective on the lending models you are evaluating would help, I am always glad to have that conversation.'],
[300,'Time to reconnect?','Would it be useful to reconnect before you finish your next business plan, or would you prefer that I stop reaching out?'],
[330,'Leaving the door open','I will close out these check-ins. If you want to revisit a conversation in the future, you know where to find me.']])
];
