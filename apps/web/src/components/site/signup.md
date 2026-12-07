# Newsletter signup

The homepage embeds the Fundraiz form selected by `FUNDRAIZ_NEWSLETTER_WIDGET_ID`. The same form opens through the link below it when a visitor cannot use the embed. Fundraiz handles contact details, confirmation and newsletter preferences. When the ID is unset, the homepage displays an unavailable message.

## Match the homepage

The signup section uses the charcoal palette. Fundraiz serves the form from its own domain, so configure these styles on each widget.

- Under **Layout**, choose **Custom**. Put first and last name on the first row and email on its own row. Keep field labels visible and turn off **Show heading**. The homepage already supplies the heading and description.
- Under **Branding**, use DM Sans for the form and button. Set **Background** to `#1b1a19`, **Question Color** to `#f3eee7` and **Answer Color** to `#1b1a19` for dark text inside the white inputs.
- Use **Sign up** for the button, with `#b43a13` for the primary and button colours, white button text, and zero for both corner radii.

## Configure the form and notification inbox

1. In Fundraiz, open **Settings → Contact Forms**. Use a dedicated widget for local testing and a separate widget for live signups.
2. Choose **Newsletter fields**. Enable **Auto-create Contact Cards**, **Double opt-in** and **Tag as newsletter signup**. Set the success message to ask the visitor to check their email.
3. Under **Notification emails**, enter the mailbox that should receive submission copies. For local tests, set this explicitly to the tester’s Gmail plus-address so Fundraiz cannot fall back to the organisation profile email. For live signups, choose the DFN staff mailbox. The visitor receives the confirmation at the address they enter.
4. Copy the ID after `/cf/` in the widget’s embed URL. Set it in `apps/web/.env.local` for development, or in the corresponding Country Site deployment for live signups. Restart the local app or redeploy after changing the ID. Mailbox changes take effect in Fundraiz for every site using that widget.
5. Set the test widget to **Active** during local signup tests and return it to **Inactive** afterwards. An active widget can also accept submissions at its Fundraiz URL.

The embed and the direct link pass Fundraiz the canonical homepage URL for the deployment’s `COUNTRY_SITE`. Fundraiz records this as the source page, including when AU and NZ share a live widget.
