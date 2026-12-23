// A class that implements Messaging.InboundEmailHandler, called with a made-up email.
Messaging.InboundEmail email = new Messaging.InboundEmail();
email.subject = 'Hello';
email.fromAddress = 'from@example.com';
email.plainTextBody = 'Body';
Messaging.InboundEnvelope env = new Messaging.InboundEnvelope();
env.fromAddress = 'envelope@example.com';
Messaging.InboundEmailHandler handler = new Msg_InboundHandler();
Messaging.InboundEmailResult result = handler.handleInboundEmail(email, env);
System.debug(result.success + ' ' + result.message);
Object asObject = handler;
System.debug(asObject instanceof Messaging.InboundEmailHandler);
