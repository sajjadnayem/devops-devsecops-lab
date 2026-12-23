# Troubleshooting exercise for milestone 2.3.
# Do not read below this line until you have diagnosed the fault.
#
# Use: source this file, then start the identity service from the same terminal.
# It changes one setting in the current terminal and nothing else.
# Undo: unset RETAIL_IDENTITY_TOKEN_MINUTES

export RETAIL_IDENTITY_TOKEN_MINUTES=0
echo "Fault loaded. Start the service as usual."
