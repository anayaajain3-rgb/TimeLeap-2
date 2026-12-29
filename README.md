# TimeLeap

*Live your life free, we'll manage your time.*

Everything is in place: landing page, email-and-password accounts, Student and Work dashboards, settings and themes. Each person's data saves to their own account. Feedback is emailed to you, and "Plan my week" and "Break into steps" use Claude.

You can do all of this in a web browser. Nothing needs to be installed.

---

## Step 1: Supabase (accounts and saving)

1. Go to **supabase.com** and sign up. Click **New project**, give it a name, pick a database password (save it somewhere) and choose the region closest to you.
2. When it finishes, open **SQL Editor → New query**. Open the file `supabase/schema.sql` from this folder, copy everything in it, paste it in, and click **Run**. You should see "Success."
3. Go to **Project Settings → API**. Copy the **Project URL** and the **anon public** key. You'll paste them into Vercel in Step 5.
4. *For easier testing (optional):* under **Authentication → Sign In / Providers → Email**, turn off **Confirm email**. Otherwise, each new user has to click a link in their email before they can log in. Supabase's built-in email only sends a few messages per hour, so turning this off helps while you test. Turn it back on before real users sign up.

## Step 2: Resend (feedback emails)

1. Go to **resend.com** and sign up **with anayaajain3@gmail.com**. Until you verify your own domain, Resend can only send to the email on your account.
2. Go to **API Keys → Create API key**, and copy it.

## Step 3: Anthropic (AI planning)

1. Go to **console.anthropic.com**, sign up, and add a small amount of credit under **Billing**.
2. Go to **API Keys → Create Key**, and copy it.

If you skip this step, the app still works. "Plan my week" and "Break into steps" then use simple built-in rules instead of AI.

## Step 4: Put the code on GitHub

1. Go to **github.com**, sign up, then click **+ → New repository**. Name it `timeleap` and click **Create repository**.
2. Click **uploading an existing file**. Unzip `timeleap-app.zip` on your computer, open the `timeleap-app` folder, select **everything inside it** and drag it onto the page. Click **Commit changes**.
3. Check that `package.json` and the `src` folder show up at the top level of the repository, not inside another folder.

## Step 5: Put it online with Vercel

1. Go to **vercel.com** and choose **Continue with GitHub**.
2. Click **Add New → Project**, find `timeleap`, and click **Import**.
3. Open **Environment Variables** and add each of these (name on the left, value on the right):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL from Step 1 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key from Step 1 |
   | `RESEND_API_KEY` | key from Step 2 |
   | `FEEDBACK_TO_EMAIL` | anayaajain3@gmail.com |
   | `ANTHROPIC_API_KEY` | key from Step 3 |

4. Click **Deploy**. After a minute or two you'll get a web address like `timeleap-abc.vercel.app`.
5. Back in Supabase, open **Authentication → URL Configuration**. Set **Site URL** to your Vercel address, and add it under **Redirect URLs** too. This makes the confirmation and password-reset emails link to your site.

**Done.** Open your web address, click Student or Work, and sign up.

---

## Making changes later

Edit a file on GitHub (open it and click the pencil icon), or upload a new version of it. Vercel puts the change live on its own within a minute or two.

If you change a key in Vercel, go to **Deployments**, open the **⋯** menu on the latest one, and choose **Redeploy**.

## If something goes wrong

| What you see | What to check |
|---|---|
| "Preview mode: accounts aren't connected yet" | The two Supabase values are missing or misspelled in Vercel. Fix them, then redeploy. |
| "Couldn't load your saved data" | `supabase/schema.sql` wasn't run (Step 1.2). |
| Sign-up says to check your email, but nothing arrives | Check spam, or turn off **Confirm email** (Step 1.4). |
| Feedback says "We couldn't send that" | Check `RESEND_API_KEY`, and that your Resend account uses anayaajain3@gmail.com. |
| Plan my week works but doesn't seem smart | `ANTHROPIC_API_KEY` is missing, or the account has no credit. It's using the built-in rules. |
| Vercel build fails | Copy the red error text from the build log and send it to Claude. |

In Vercel, open your project → **Logs** to see errors from the server.

## What's in this folder

| Path | What it is |
|---|---|
| `src/lib/timeleap.js` | The whole interface: landing page, sign-in, dashboards, timer, settings and themes |
| `src/app/globals.css` | Colors, fonts and layout for every theme |
| `src/app/api/feedback/route.ts` | Emails feedback through Resend |
| `src/app/api/ai/route.ts` | Asks Claude to plan the week or break a project into steps (signed-in users only) |
| `src/lib/supabase.ts` | Connects to Supabase |
| `supabase/schema.sql` | Database setup to run once |
| `.env.example` | List of the keys the app needs |

## Not built yet

These need developer approval from each company, so they come later: live syncing with Canvas, Google Classroom, Microsoft 365, Teams and Outlook, inbox scanning, Spotify playback, and phone notifications. Importing an `.ics` calendar file already works under **Apps**.
