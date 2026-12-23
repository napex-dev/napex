// variant: communities
// The pages Experience Cloud ships, which the standard site-template controllers return (ChangePasswordController, ForgotPasswordController).
List<String> out = new List<String>();
PageReference change = Page.ChangePassword;
out.add('change ' + change.getUrl());
PageReference confirm = Page.ForgotPasswordConfirm;
out.add('confirm ' + confirm.getUrl());
out.add('redirect ' + confirm.getRedirect());
confirm.setRedirect(true);
out.add('redirect after ' + confirm.getRedirect());
change.getParameters().put('token', 'a b');
out.add('param ' + change.getUrl());
PageReference lower = Page.changepassword;
out.add('case ' + lower.getUrl());
for (String s : out) System.debug(s);
