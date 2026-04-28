# n8n Workflow: ESXi VM Shutdown then iDRAC Host Poweroff

This folder contains an importable n8n workflow:

- `esxi-idrac-shutdown-workflow.json`

## What it does

1. SSH to ESXi (`10.92.201.100`) and find powered-on VMs.
2. Request graceful shutdown for each running VM.
3. Wait up to 10 minutes for VMs to stop.
4. Force power-off any VM still running after timeout.
5. Confirm there are no running VMs left.
6. SSH to iDRAC (`10.92.201.99`) and run `racadm serveraction powerdown`.

## Setup in n8n

1. Import the JSON workflow.
2. Create two **SSH credentials** in n8n:
   - One for ESXi (`10.92.201.100`)
   - One for iDRAC (`10.92.201.99`)
3. In each SSH node, select the matching credential.
4. Run manually, then switch trigger type if you want scheduled execution.

## Notes

- The workflow intentionally powers off VMs before powering down the host.
- If any VM remains powered on at final check, the ESXi node exits with error and iDRAC shutdown does not run.
- You can remove the force-power-off section if you only want graceful shutdown behavior.
