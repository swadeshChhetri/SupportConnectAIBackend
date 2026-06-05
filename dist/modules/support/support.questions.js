export const SUPPORT_QUESTIONS = {
    account: {
        cant_log_in: [
            "Please share:\n1️⃣ Email or username",
            "What exact error message do you see (if any)?",
            "When did this issue start?",
        ],
        forgot_password: [
            "Please share:\n1️⃣ Email or username",
            "Did you try resetting the password?",
            "When did this issue start?",
        ],
        account_locked: [
            "Please share:\n1️⃣ Email or username",
            "Do you know why the account was locked?",
            "When did this issue start?",
        ],
        general: [
            "Please describe the account issue.",
            "When did this issue start?",
        ],
    },
    billing: {
        payment_failed: [
            "Which payment method did you use?",
            "Do you see any error message?",
            "When did this happen?",
        ],
        charged_twice: [
            "Which invoice was charged twice?",
            "Do you have the invoice ID?",
            "When did you notice this?",
        ],
        general: [
            "Please describe the billing issue.",
            "When did this issue start?",
        ],
    },
    technical: {
        general: [
            "Which feature is not working?",
            "What error or unexpected behavior do you see?",
            "Which device/browser are you using?",
        ],
    },
    orders: {
        general: [
            "Is this about a new or existing order?",
            "Do you have an order ID?",
            "What exactly is the issue?",
        ],
    },
};
